import assert from "node:assert/strict";
import test from "node:test";
import {
  draftEmail,
  integrationStatus,
  normalizePhone,
  toolsFromStatus,
  validatePublicHttpsUrl,
  whatsappDraftLinks,
} from "./integrations";

test("integration status is honest without keys", () => {
  const status = integrationStatus({});
  assert.equal(status.browser.configured, false);
  assert.equal(status.voice.configured, false);
  assert.equal(status.email.configured, false);
  assert.equal(status.whatsapp.configured, true);
  assert.match(status.whatsapp.detail, /own number/);
});

test("integration status detects configured providers", () => {
  const env = {
    OBSCURA_CDP_URL: "wss://browser.example.com/devtools/browser",
    OBSCURA_CDP_TOKEN: "test-token",
    OPENAI_API_KEY: "test",
    BREVO_API_KEY: "test",
    MAIL_FROM: "hello@example.com",
    GMAIL_REFRESH_TOKEN: "test",
    GOOGLE_CLIENT_ID: "id",
    GOOGLE_CLIENT_SECRET: "secret",
  };
  assert.deepEqual(toolsFromStatus(env), {
    chat: false,
    browser: true,
    voice: true,
    whatsapp: true,
    email: true,
    emailRead: false,
    payment: false,
  });
});

test("browser URL guard blocks private and credential links", () => {
  assert.equal(validatePublicHttpsUrl("https://example.com/page").hostname, "example.com");
  assert.throws(() => validatePublicHttpsUrl("http://example.com"));
  assert.throws(() => validatePublicHttpsUrl("https://127.0.0.1/admin"));
  assert.throws(() => validatePublicHttpsUrl("https://user:pass@example.com"));
});

test("whatsapp draft uses wa.me owner-send without business number", () => {
  assert.equal(normalizePhone("98765 43210"), "919876543210");
  const links = whatsappDraftLinks("+91 98765 43210", "Hello, price please?");
  assert.match(links.whatsappUrl, /^https:\/\/wa\.me\/919876543210\?text=/);
  assert.equal(links.sending, "owner_taps_send");
  assert.match(links.telegramUrl, /^https:\/\/t\.me\/share\/url/);
});

test("email draft requires approval state", () => {
  assert.equal(
    draftEmail({ to: "Supplier@Example.com", subject: "Quote", body: "Please share price." }).status,
    "draft_awaiting_approval",
  );
  assert.throws(() => draftEmail({ to: "bad", subject: "x", body: "y" }));
});
