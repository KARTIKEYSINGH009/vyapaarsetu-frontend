import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Ruthless guard: pickle/jar/Sunita/canonical supplier names may live only in
// the explicit labelled example (film transcript, demo-data engine, tests,
// README canonical section). User-facing defaults must stay any-business.
const banned = /pickle|Sunita|Shree|JarWala|PackPro/i;
const surfaces = [
  "figma-ui/src/app/Workspace.tsx",
  "figma-ui/src/app/Onboarding.tsx",
  "figma-ui/src/app/ui.tsx",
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
  const home = readFileSync("figma-ui/src/app/Landing.tsx", "utf8");
  assert.doesNotMatch(home, /1,000 jars|₹13\.90|₹1,100|₹15\.00/);
});

test("exact ZIP UI carries the Business Bridge aim without old defaults", () => {
  const files = [
    "src/app/(frontend)/Home.tsx",
    "src/app/(frontend)/Board.tsx",
    "src/app/(frontend)/Chat.tsx",
    "src/app/(frontend)/Account.tsx",
    "src/app/(frontend)/Onboarding.tsx",
    "src/app/(frontend)/preview/page.tsx",
    "src/app/(frontend)/agents.ts",
  ];
  const text = files.map((file) => readFileSync(file, "utf8")).join("\n");
  assert.doesNotMatch(text, /Maya|food-grade jars|1,000 jars|₹3,200|Buying requests|buying workspace|Big buying|className="[^"]*underline/i);
  assert.match(text, /Business Bridge/);
  assert.match(text, /Finds customers and suppliers/);
  assert.match(text, /Drafts and follows up/);
  assert.match(text, /Connects both sides/);
  assert.match(text, /Blocks hidden costs/);
  assert.match(text, /Checks the maths/);
});

test("hero is the original exact ZIP voyage composition with the new aim", () => {
  const home = readFileSync("src/app/(frontend)/Home.tsx", "utf8");
  const css = readFileSync("src/app/(frontend)/styles.css", "utf8");
  // Kartikey 2 Jan 2027: rollback to the original voyage image hero.
  assert.match(home, /<div className="dawn">/);
  assert.match(home, /Any business\./);
  assert.match(home, /Your own/);
  assert.match(home, /<em>team\.<\/em>/);
  assert.match(home, /VyapaarSetu means Business Bridge/);
  assert.match(home, /customers, suppliers and partners/);
  assert.match(home, /Try the workspace/);
  assert.match(home, /<Film \/>/);
  assert.match(css, /url\('\/voyage\.webp'\) center center\/cover/);
  assert.doesNotMatch(home, /TableHero|Ask once\.|Just approve\./);
  assert.doesNotMatch(css, /exact-hero|table-empty|prop-directory/);
});
