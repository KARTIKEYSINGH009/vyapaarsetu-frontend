import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  blankFigmaData,
  mapFigmaJob,
  mapFigmaJobStatus,
  mergeFigmaData,
  normalizeFigmaData,
  parseFigmaContact,
  parseFigmaSignup,
  parseFigmaWorkspacePatch,
} from "./figma-adapter";

test("signup adapter maps SPA payload onto the register contract", () => {
  assert.deepEqual(
    parseFigmaSignup({
      email: " Owner@Example.com ",
      password: "correct horse battery",
      name: " Meera ",
      acceptedTerms: true,
      acceptedPrivacy: true,
    }),
    {
      fullName: "Meera",
      email: "owner@example.com",
      password: "correct horse battery",
      businessName: "Meera",
      termsAccepted: true,
      consentVersion: "v1.0-2026",
    },
  );
  for (const bad of [
    { email: "a@b.co", password: "x".repeat(12), name: "Meera", acceptedTerms: false, acceptedPrivacy: true },
    { email: "a@b.co", password: "x".repeat(12), name: "Meera", acceptedTerms: true },
    { email: "not-an-email", password: "x".repeat(12), name: "Meera", acceptedTerms: true, acceptedPrivacy: true },
    { email: "a@b.co", password: "x".repeat(12), name: "M", acceptedTerms: true, acceptedPrivacy: true },
  ]) {
    assert.throws(() => parseFigmaSignup(bad), /accept|valid|at least|Too small/i);
  }
});

test("workspace patch strips jobs/audit projections and unknown keys", () => {
  const patch = parseFigmaWorkspacePatch({
    name: "Meera",
    jobs: [{ id: "job-1", label: "Forged", status: "completed" }],
    audit: [{ date: "2027-01-01", action: "forged" }],
    isPlatformAdmin: true,
    searched: ["Customers"],
  });
  assert.deepEqual(patch, { name: "Meera", searched: ["Customers"] });
  assert.deepEqual(parseFigmaWorkspacePatch({}), {});
});

test("workspace patch validation is bounded", () => {
  assert.throws(() => parseFigmaWorkspacePatch({ name: "x".repeat(81) }));
  assert.throws(() => parseFigmaWorkspacePatch({ chats: Array.from({ length: 501 }, () => ({ id: "c", agent: "Kito", messages: [] })) }));
  assert.throws(() => parseFigmaWorkspacePatch({ chats: [{ id: "c", agent: "Nobody", messages: [] }] }));
  const protoPatch = parseFigmaWorkspacePatch(JSON.parse('{"profile":{"roles":[],"aim":"","fields":{"__proto__":"x"}}}'));
  assert.deepEqual(protoPatch.profile?.fields, {});
  assert.equal(({} as Record<string, unknown>).x, undefined);
  assert.throws(() => parseFigmaWorkspacePatch({ profile: { roles: [], aim: "", fields: { "bad-key": "y" } } }));
  assert.throws(() => parseFigmaWorkspacePatch({ work: [{ id: "w", type: "Task", agent: "Kito", party: "p", note: "x".repeat(16001), date: "2027-01-01", simulated: true, status: "Waiting" }] }));
  assert.throws(() => parseFigmaWorkspacePatch("nope"));
  assert.throws(() => parseFigmaWorkspacePatch(null));
});

test("merge and normalise fill Data defaults without projections", () => {
  assert.deepEqual(normalizeFigmaData(null), blankFigmaData());
  assert.deepEqual(normalizeFigmaData({ name: "Meera" }), { ...blankFigmaData(), name: "Meera" });
  const merged = mergeFigmaData(
    { ...blankFigmaData(), name: "Old", dismissed: ["a"], jobs: [{ id: "j", label: "l", status: "pending" }] },
    { name: "New" },
  );
  assert.equal(merged.name, "New");
  assert.deepEqual(merged.dismissed, ["a"]);
  assert.equal(merged.jobs, undefined);
});

test("job status mapping covers the background_jobs lifecycle", () => {
  assert.equal(mapFigmaJobStatus("queued"), "pending");
  assert.equal(mapFigmaJobStatus("running"), "pending");
  assert.equal(mapFigmaJobStatus("succeeded"), "completed");
  assert.equal(mapFigmaJobStatus("failed"), "failed");
  assert.equal(mapFigmaJobStatus("dead"), "failed");
  assert.deepEqual(mapFigmaJob({ id: "job-1", jobType: "match_sweep", status: "dead" }), {
    id: "job-1",
    label: "Match sweep",
    status: "failed",
  });
});

test("contact validation bounds and normalises", () => {
  assert.deepEqual(parseFigmaContact({ name: " Meera ", email: "MEERA@example.com", message: " Hello " }), {
    name: "Meera",
    email: "meera@example.com",
    message: "Hello",
  });
  assert.throws(() => parseFigmaContact({ name: "Meera", email: "a@b.co", message: "x".repeat(2001) }));
  assert.throws(() => parseFigmaContact({ name: "", email: "a@b.co", message: "hi" }));
});

test("adapter routes are scoped, same-origin and rate limited; init probe covers new tables", () => {
  const read = (path: string) => readFileSync(path, "utf8");
  const init = read("src/db/init.ts");
  assert.match(init, /CREATE TABLE IF NOT EXISTS figma_workspace_state/);
  assert.match(init, /CREATE TABLE IF NOT EXISTS contact_messages/);
  assert.match(init, /to_regclass\('public\.figma_workspace_state'\)/);
  assert.match(init, /to_regclass\('public\.contact_messages'\)/);
  assert.match(init, /FIGMA_DDL/);

  const session = read("src/app/api/auth/session/route.ts");
  assert.match(session, /requireWorkspaceContext/);
  assert.match(session, /workspace:read/);
  assert.match(session, /enforceRateLimit/);

  const signup = read("src/app/api/auth/signup/route.ts");
  assert.match(signup, /assertSameOrigin/);
  assert.match(signup, /enforceRateLimit/);
  assert.match(signup, /from "\.\.\/register\/route"/);
  assert.doesNotMatch(signup, /headers\.set\("cookie"/);

  const workspace = read("src/app/api/workspace/route.ts");
  assert.match(workspace, /assertSameOrigin/);
  assert.match(workspace, /rfq:write/);
  assert.match(workspace, /ctx\.activeWorkspace\.id/);
  assert.equal(workspace.match(/await enforceRateLimit/g)?.length, 2);

  const contact = read("src/app/api/contact/route.ts");
  assert.match(contact, /assertSameOrigin/);
  assert.match(contact, /contactMessages/);
  assert.equal(contact.match(/await enforceRateLimit/g)?.length, 2);

  const retry = read("src/app/api/jobs/[id]/retry/route.ts");
  assert.match(retry, /assertSameOrigin/);
  assert.match(retry, /enforceRateLimit/);
  assert.match(retry, /eq\(backgroundJobs\.workspaceId, workspaceId\)/);
  assert.match(retry, /runJobById\(workspaceId, id\)/);
  assert.match(retry, /status: "queued", attempts: 0, runAfter: new Date\(\)/);
});
