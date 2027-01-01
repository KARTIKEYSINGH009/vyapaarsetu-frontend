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

test("hero uses exact Gemini BridgeStory with body0-body5 avatars", () => {
  const home = readFileSync("src/app/(frontend)/Home.tsx", "utf8");
  const bridge = readFileSync("src/components/hero/BridgeStory.tsx", "utf8");
  const agents = readFileSync("src/components/hero/bridgeAgents.ts", "utf8");
  const css = readFileSync("src/app/(frontend)/styles.css", "utf8");
  const bridgeCss = readFileSync("src/components/hero/BridgeStory.module.css", "utf8");
  assert.match(home, /import BridgeStory from '@\/components\/hero\/BridgeStory'/);
  assert.match(home, /<BridgeStory \/>/);
  for (let i = 0; i < 6; i++) assert.match(agents, new RegExp(`/body${i}\\.webp`));
  for (const name of ["Echo", "Pico", "Kito", "Moss", "Aster", "Tally"]) assert.match(agents, new RegExp(name));
  assert.match(bridge, /Suppliers/);
  assert.match(bridge, /Customers/);
  assert.match(agents, /Owner need/);
  assert.match(agents, /Goods & pay/);
  assert.match(bridge, /data-eye/);
  assert.match(bridgeCss, /background: transparent/);
  assert.doesNotMatch(bridgeCss, /linear-gradient|radial-gradient|voyage\.webp/);
  // Real bridge structure, not a single line: deck planks, rails, posts,
  // cables, piers and banks, with the Goods received label fixed.
  for (const part of ["data-bridge-plank", "data-bridge-post", 'data-bridge-build="deck"',
    'data-bridge-build="rails"', 'data-bridge-build="cables"', 'data-bridge-build="piers"',
    "Goods received"]) assert.match(bridge, new RegExp(part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.doesNotMatch(bridge, /Stoles received|archMain/);
  assert.doesNotMatch(css, /voyage\.webp/);
});
