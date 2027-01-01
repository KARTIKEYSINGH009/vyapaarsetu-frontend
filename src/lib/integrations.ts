/**
 * Provider integrations for the agent workspace.
 *
 * Honesty rules:
 * - Obscura is self-hosted (Apache-2.0). It is "connected" only when a
 *   server-side CDP endpoint is configured; Vercel functions cannot host it.
 * - TinyASR/on-device dictation is first choice in the UI. Whisper is an
 *   explicit server fallback and needs OPENAI_API_KEY or a self-hosted
 *   WHISPER_API_URL (OpenAI-compatible transcription endpoint).
 * - Email sending uses Brevo (transactional) or Gmail OAuth. Reading email
 *   requires Gmail OAuth; Brevo transactional sending alone cannot read an
 *   inbox. Drafts are persisted and sending requires owner approval.
 * - Without a WhatsApp Business number there is no API sending. We create a
 *   draft plus a wa.me deep link; the owner taps send from their own number.
 */

export type ServiceStatus = {
  configured: boolean;
  provider: string;
  detail: string;
};

export function integrationStatus(env: Record<string,string|undefined> = process.env) {
  const obscura = Boolean(env.OBSCURA_CDP_URL);
  const whisper = Boolean(env.OPENAI_API_KEY || env.WHISPER_API_URL);
  const brevo = Boolean(env.BREVO_API_KEY && env.MAIL_FROM);
  const gmail = Boolean(
    (env.GMAIL_ACCESS_TOKEN || env.GMAIL_REFRESH_TOKEN) &&
      (env.GMAIL_ACCESS_TOKEN || (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET)),
  );
  return {
    browser: {
      configured: obscura,
      provider: "Obscura (open source, self-hosted)",
      detail: obscura
        ? "Obscura CDP endpoint configured. Research is read-only and evidence is saved for approval."
        : "Not connected. Host Obscura with Docker and set OBSCURA_CDP_URL and OBSCURA_CDP_TOKEN.",
    } satisfies ServiceStatus,
    voice: {
      configured: whisper,
      provider: "TinyASR on-device first, Whisper fallback",
      detail: whisper
        ? "On-device voice first. Whisper fallback is configured for recordings you approve sending."
        : "TinyASR/browser dictation on this device. Whisper fallback needs OPENAI_API_KEY or WHISPER_API_URL.",
    } satisfies ServiceStatus,
    email: {
      configured: brevo || gmail,
      provider: gmail ? "Gmail OAuth" : brevo ? "Brevo" : "Brevo or Gmail OAuth",
      detail: gmail
        ? "Gmail connected for draft, send and inbox read after owner approval."
        : brevo
          ? "Brevo can send approved drafts. Inbox reading needs Gmail OAuth."
          : "Not connected. Add Brevo for sending and Gmail OAuth for reading.",
    } satisfies ServiceStatus,
    emailRead: {
      configured: gmail,
      provider: "Gmail OAuth",
      detail: gmail ? "Inbox sync available." : "Inbox reading needs Gmail OAuth refresh token.",
    } satisfies ServiceStatus,
    whatsapp: {
      configured: true,
      provider: "Draft + wa.me owner-send",
      detail:
        "No WhatsApp Business number needed. Pico drafts, you tap the wa.me link and send from your own number.",
    } satisfies ServiceStatus,
  };
}

export function toolsFromStatus(env: Record<string,string|undefined> = process.env) {
  const s = integrationStatus(env);
  return {
    chat: false,
    browser: s.browser.configured,
    voice: s.voice.configured,
    whatsapp: true,
    email: s.email.configured,
    emailRead: s.emailRead.configured,
    payment: false,
  };
}

const privateHost =
  /^(localhost|.*\.local|.*\.internal|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|::1|fc|fd|fe80)/i;

export function validatePublicHttpsUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Enter a valid HTTPS link.");
  }
  if (url.protocol !== "https:") throw new Error("Agent browser only opens HTTPS links.");
  if (url.username || url.password) throw new Error("Links with embedded credentials are blocked.");
  if (privateHost.test(url.hostname)) throw new Error("Private or local addresses are blocked.");
  return url;
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "").replace(/^00/, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length < 10 || digits.length > 15) throw new Error("Enter a valid WhatsApp number with country code.");
  return digits;
}

export function whatsappDraftLinks(phone: string, message: string) {
  const clean = message.trim().slice(0, 3500);
  if (!clean) throw new Error("Draft message is empty.");
  const number = phone.trim() ? normalizePhone(phone) : "";
  return {
    whatsappUrl: `https://wa.me/${number}?text=${encodeURIComponent(clean)}`,
    telegramUrl: `https://t.me/share/url?url=${encodeURIComponent("https://vyapaarsetu-ai.vercel.app")}&text=${encodeURIComponent(clean)}`,
    mailtoUrl: `mailto:?subject=${encodeURIComponent("VyapaarSetu message")}&body=${encodeURIComponent(clean)}`,
    copyText: clean,
    sending: "owner_taps_send" as const,
  };
}

export function draftEmail(input: { to: string; subject: string; body: string }) {
  const to = input.to.trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(to) || to.length > 254) throw new Error("Enter a valid recipient email.");
  const subject = input.subject.trim().slice(0, 180);
  const body = input.body.trim().slice(0, 12000);
  if (!subject || !body) throw new Error("Email subject and body are required.");
  return { to, subject, body, status: "draft_awaiting_approval" as const };
}

async function gmailAccessToken(env: Record<string,string|undefined> = process.env): Promise<string> {
  if (env.GMAIL_ACCESS_TOKEN) return env.GMAIL_ACCESS_TOKEN;
  if (!env.GMAIL_REFRESH_TOKEN || !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    throw new Error("Gmail OAuth is not configured.");
  }
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      refresh_token: env.GMAIL_REFRESH_TOKEN,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) throw new Error(`Gmail token refresh failed (${res.status}).`);
  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) throw new Error("Gmail token refresh returned no access token.");
  return data.access_token;
}

function base64Url(input: string) {
  return Buffer.from(input, "utf8").toString("base64url");
}

export async function sendEmail(input: { to: string; subject: string; body: string }) {
  const draft = draftEmail(input);
  const env = process.env;
  if (env.BREVO_API_KEY && env.MAIL_FROM) {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "content-type": "application/json", "api-key": env.BREVO_API_KEY },
      body: JSON.stringify({
        sender: { email: env.MAIL_FROM, name: env.MAIL_FROM_NAME || "VyapaarSetu" },
        to: [{ email: draft.to }],
        subject: draft.subject,
        textContent: draft.body,
      }),
    });
    if (!res.ok) throw new Error(`Brevo send failed (${res.status}).`);
    const data = (await res.json().catch(() => ({}))) as { messageId?: string };
    return { sent: true, provider: "brevo", providerMessageId: data.messageId ?? null };
  }
  const token = await gmailAccessToken(env).catch(() => null);
  if (token) {
    const raw = base64Url(
      `To: ${draft.to}\r\nSubject: ${draft.subject.replace(/[\r\n]/g, " ")}\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n${draft.body}`,
    );
    const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ raw }),
    });
    if (!res.ok) throw new Error(`Gmail send failed (${res.status}).`);
    const data = (await res.json()) as { id?: string };
    return { sent: true, provider: "gmail", providerMessageId: data.id ?? null };
  }
  throw new Error("Email sending is not connected. Add Brevo or Gmail OAuth.");
}

function decodeGmailBody(data?: string) {
  if (!data) return "";
  return Buffer.from(data.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
}

function gmailText(payload: any): string {
  if (!payload) return "";
  if (payload.mimeType === "text/plain" && payload.body?.data) return decodeGmailBody(payload.body.data);
  for (const part of payload.parts ?? []) {
    const text = gmailText(part);
    if (text) return text;
  }
  return payload.body?.data ? decodeGmailBody(payload.body.data).replace(/<[^>]+>/g, " ") : "";
}

export async function readGmailInbox(limit = 10) {
  const token = await gmailAccessToken();
  const listRes = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${Math.min(25, Math.max(1, limit))}&labelIds=INBOX`,
    { headers: { authorization: `Bearer ${token}` } },
  );
  if (!listRes.ok) throw new Error(`Gmail inbox read failed (${listRes.status}).`);
  const list = (await listRes.json()) as { messages?: { id: string }[] };
  const messages = [];
  for (const item of list.messages ?? []) {
    const res = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${item.id}?format=full`, {
      headers: { authorization: `Bearer ${token}` },
    });
    if (!res.ok) continue;
    const msg = (await res.json()) as any;
    const headers = Object.fromEntries(
      (msg.payload?.headers ?? []).map((h: any) => [String(h.name).toLowerCase(), String(h.value)]),
    );
    messages.push({
      providerMessageId: msg.id,
      threadId: msg.threadId ?? null,
      from: headers.from ?? "",
      to: headers.to ?? "",
      subject: headers.subject ?? "(no subject)",
      snippet: msg.snippet ?? "",
      body: gmailText(msg.payload).slice(0, 12000),
      receivedAt: msg.internalDate ? new Date(Number(msg.internalDate)).toISOString() : null,
    });
  }
  return messages;
}

export async function transcribeWithWhisper(audioDataUrl: string, language?: string) {
  const match = /^data:(audio\/[a-z0-9.+-]+);base64,([a-z0-9+/=]+)$/i.exec(audioDataUrl.trim());
  if (!match) throw new Error("Send a supported audio recording.");
  const bytes = Buffer.from(match[2], "base64");
  if (!bytes.length || bytes.length > 25 * 1024 * 1024) throw new Error("Audio must be under 25 MB.");
  const env = process.env;
  const endpoint = env.WHISPER_API_URL || "https://api.openai.com/v1/audio/transcriptions";
  const key = env.WHISPER_API_KEY || env.OPENAI_API_KEY;
  if (!env.WHISPER_API_URL && !key) throw new Error("Whisper fallback is not connected.");
  const ext = match[1].includes("mp4") ? "mp4" : match[1].includes("ogg") ? "ogg" : match[1].includes("wav") ? "wav" : "webm";
  const form = new FormData();
  form.append("file", new Blob([bytes], { type: match[1] }), `voice.${ext}`);
  form.append("model", env.WHISPER_MODEL || "whisper-1");
  if (language) form.append("language", language.slice(0, 5));
  const res = await fetch(endpoint, {
    method: "POST",
    headers: key ? { authorization: `Bearer ${key}` } : undefined,
    body: form,
  });
  if (!res.ok) throw new Error(`Whisper transcription failed (${res.status}).`);
  const data = (await res.json()) as { text?: string };
  if (!data.text?.trim()) throw new Error("Whisper returned no transcript.");
  return { text: data.text.trim(), provider: env.WHISPER_API_URL ? "whisper-local" : "whisper-api" };
}

type CdpMessage = { id?: number; method?: string; params?: any; result?: any; error?: any; sessionId?: string };

async function obscuraWsUrl(): Promise<string> {
  const raw = process.env.OBSCURA_CDP_URL;
  if (!raw) throw new Error("Obscura is not connected. Host it and set OBSCURA_CDP_URL.");
  const token = process.env.OBSCURA_CDP_TOKEN;
  if (raw.startsWith("ws://") || raw.startsWith("wss://")) {
    const url = new URL(raw);
    if (token && !url.searchParams.has("token")) url.searchParams.set("token", token);
    return url.toString();
  }
  const base = raw.replace(/\/$/, "");
  const res = await fetch(`${base}/json/version`, {
    headers: token ? { authorization: `Bearer ${token}` } : undefined,
  });
  if (!res.ok) throw new Error(`Obscura endpoint check failed (${res.status}).`);
  const data = (await res.json()) as { webSocketDebuggerUrl?: string };
  if (!data.webSocketDebuggerUrl) throw new Error("Obscura endpoint returned no CDP WebSocket.");
  const url = new URL(data.webSocketDebuggerUrl);
  if (token && !url.searchParams.has("token")) url.searchParams.set("token", token);
  return url.toString();
}

export async function runObscuraResearch(input: { url: string; task: string }) {
  const target = validatePublicHttpsUrl(input.url);
  const wsUrl = await obscuraWsUrl();
  const ws = new WebSocket(wsUrl);
  let nextId = 1;
  const pending = new Map<number, { resolve: (v: any) => void; reject: (e: Error) => void }>();
  const events: CdpMessage[] = [];
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Obscura connection timed out.")), 10000);
    ws.addEventListener("open", () => { clearTimeout(timer); resolve(); }, { once: true });
    ws.addEventListener("error", () => { clearTimeout(timer); reject(new Error("Could not connect to Obscura.")); }, { once: true });
  });
  ws.addEventListener("message", (event) => {
    const msg = JSON.parse(String(event.data)) as CdpMessage;
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id)!;
      pending.delete(msg.id);
      if (msg.error) p.reject(new Error(msg.error.message || "Obscura CDP error."));
      else p.resolve(msg.result);
    } else if (msg.method) events.push(msg);
  });
  const call = (method: string, params: Record<string, unknown> = {}, sessionId?: string) =>
    new Promise<any>((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
      setTimeout(() => {
        if (pending.delete(id)) reject(new Error(`Obscura ${method} timed out.`));
      }, 30000);
    });
  try {
    const { targetId } = await call("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await call("Target.attachToTarget", { targetId, flatten: true });
    await call("Page.enable", {}, sessionId);
    await call("Runtime.enable", {}, sessionId);
    await call("Page.navigate", { url: target.toString() }, sessionId);
    await new Promise((r) => setTimeout(r, 3500));
    const evaluated = await call(
      "Runtime.evaluate",
      {
        expression: `({url:location.href,title:document.title,text:(document.body?.innerText||'').slice(0,12000),links:[...document.querySelectorAll('a[href]')].slice(0,40).map(a=>({text:(a.textContent||'').trim().slice(0,160),href:a.href}))})`,
        returnByValue: true,
        awaitPromise: true,
      },
      sessionId,
    );
    const value = evaluated?.result?.value ?? {};
    validatePublicHttpsUrl(String(value.url || target.toString()));
    let screenshot: string | null = null;
    try {
      const shot = await call("Page.captureScreenshot", { format: "png", captureBeyondViewport: false }, sessionId);
      screenshot = shot?.data ? `data:image/png;base64,${shot.data}` : null;
    } catch { screenshot = null; }
    await call("Target.closeTarget", { targetId }).catch(() => null);
    return {
      provider: "obscura",
      task: input.task.trim().slice(0, 1000),
      requestedUrl: target.toString(),
      finalUrl: String(value.url || target.toString()),
      title: String(value.title || ""),
      text: String(value.text || "").slice(0, 12000),
      links: Array.isArray(value.links) ? value.links : [],
      screenshot,
      readOnly: true,
      externalActionTaken: false,
      approvalRequiredBeforeExternalAction: true,
    };
  } finally {
    ws.close();
  }
}
