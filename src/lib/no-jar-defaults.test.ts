import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Ruthless guard: pickle/jar/Sunita/canonical supplier names may live only in
// the explicit labelled example (film transcript, demo-data engine, tests,
// README canonical section). User-facing defaults must stay any-business.
const banned = /pickle|Sunita|Shree|JarWala|PackPro/i;
const surfaces = [
  "src/app/(frontend)/Home.tsx",
  "src/app/(frontend)/agents.ts",
  "src/app/(frontend)/Chat.tsx",
  "src/app/(frontend)/Board.tsx",
  "src/app/(frontend)/Workspace.tsx",
  "src/app/(frontend)/judge-demo/page.tsx",
  "src/app/(frontend)/agent-flow/page.tsx",
  "src/app/(frontend)/agent-ui.tsx",
  "src/app/api/agent/drafts/route.ts",
  "src/app/api/agent/judge-demo/route.ts",
  "src/app/api/agent/reminders/route.ts",
];
for (const file of surfaces) {
  test(`no pickle-jar defaults in ${file}`, () => {
    assert.doesNotMatch(readFileSync(file, "utf8"), banned, file);
  });
}
test("landing steps and pricing carry no canonical jar numbers", () => {
  const home = readFileSync("src/app/(frontend)/Home.tsx", "utf8");
  assert.doesNotMatch(home, /1,000 jars|₹13\.90|₹1,100|₹15\.00/);
});
