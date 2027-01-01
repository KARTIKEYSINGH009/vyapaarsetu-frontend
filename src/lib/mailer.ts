import { isProduction } from "./env";
import { sendEmail } from "./integrations";
import { logEvent } from "./logger";

export interface MailDeliveryResult {
  sent: boolean;
  providerConfigured: boolean;
  devPreviewUrl?: string;
}

async function send(
  to: string,
  subject: string,
  html: string,
  url: string,
  requestId: string,
  kind: string,
): Promise<MailDeliveryResult> {
  const configured = Boolean(
    (process.env.BREVO_API_KEY && process.env.MAIL_FROM) ||
      process.env.GMAIL_ACCESS_TOKEN ||
      process.env.GMAIL_REFRESH_TOKEN,
  );
  if (!configured) {
    if (!isProduction()) {
      console.info(`[DEV MAIL] ${subject} for ${to}: ${url}`);
      return { sent: false, providerConfigured: false, devPreviewUrl: url };
    }
    logEvent("warn", `mailer.${kind}_skipped_no_provider`, {
      requestId,
      recipientDomain: to.split("@")[1] ?? "unknown",
    });
    return { sent: false, providerConfigured: false };
  }
  try {
    const body = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    await sendEmail({ to, subject, body: `${body}\n\n${url}` });
    return { sent: true, providerConfigured: true };
  } catch (err) {
    logEvent("error", `mailer.${kind}_failed`, {
      requestId,
      message: err instanceof Error ? err.message : "unknown",
    });
    return { sent: false, providerConfigured: true };
  }
}

export const sendVerificationEmail = (p: { to: string; verifyUrl: string; requestId: string }) =>
  send(p.to, "Verify your VyapaarSetu email", "<p>Verify your email:</p>", p.verifyUrl, p.requestId, "verification");
export const sendPasswordResetEmail = (p: { to: string; resetUrl: string; requestId: string }) =>
  send(p.to, "Reset your VyapaarSetu password", "<p>Reset your password:</p>", p.resetUrl, p.requestId, "reset");
export const sendInviteEmail = (p: { to: string; inviteUrl: string; requestId: string }) =>
  send(p.to, "Join a VyapaarSetu workspace", "<p>You were invited:</p>", p.inviteUrl, p.requestId, "invite");
