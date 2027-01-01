import { test } from "node:test";
import assert from "node:assert/strict";
import { extractStoryDeterministic, proposalsFor, runSpecialists } from "./agent-flow";

test("Hindi story extraction proposes canonical memory for confirmation", () => {
  const memory = extractStoryDeterministic("Main achar banati hoon. 1000 glass jars chahiye, 15 rupaye se neeche.");
  assert.equal(memory.quantity, 1000);
  assert.equal(memory.ceilingPaise, 1500);
  assert.equal(memory.language, "hi");
  assert.equal(proposalsFor(memory, "deterministic").length, 4);
});

test("six specialists honest deterministic trace and canonical maths", () => {
  const result = runSpecialists(extractStoryDeterministic("1000 jars below 15 rupaye"));
  assert.deepEqual(result.trace.map((t) => t.agent), ["Lead", "Sourcing", "Negotiator", "Pooling", "Guard", "Benchmark"]);
  assert.ok(result.trace.every((t) => t.mode === "DETERMINISTIC" && t.durationMs >= 0));
  assert.equal(result.quotes.find((q) => q.supplier === "Shree Packaging")?.landedPaise, 1540);
  assert.equal(result.quotes.find((q) => q.supplier === "Shree Packaging")?.blocked, true);
  assert.equal(result.quotes.find((q) => q.supplier === "JarWala")?.landedPaise, 1460);
  assert.equal(result.best.supplier, "PackPro");
  assert.equal(result.best.landedPaise, 1390);
  assert.equal(result.saving.totalPaise, 110000);
  assert.equal(result.pool.founderCount, 5);
  assert.equal(result.pool.totalUnits, 5000);
  assert.match(result.hindiSummary, /₹1,100/);
});

test("price before quantity still parses the quantity", () => {
  const memory = extractStoryDeterministic("Under ₹15 I need 1,000 glass jars for my pickles.");
  assert.equal(memory.quantity, 1000);
  assert.equal(memory.ceilingPaise, 1500);
});

test("ceiling at or above ₹15.40 does not falsely claim Guard blocked Shree", () => {
  const memory = { ...extractStoryDeterministic("1000 jars below 15 rupaye"), ceilingPaise: 1600 };
  const result = runSpecialists(memory);
  assert.equal(result.guard.trap.blocked, false);
  assert.doesNotMatch(result.trace.find((t) => t.agent === "Guard")!.detail, /blocked above/);
  assert.doesNotMatch(result.hindiSummary, /Guard ne rok diya/);
});

test("unknown facts are asked, never invented", () => {
  const memory = extractStoryDeterministic("I run a small business and need help growing.");
  assert.equal(memory.quantity, 0);
  assert.equal(memory.ceilingPaise, 0);
  assert.equal(memory.itemLabel, "Not told yet");
  assert.throws(() => runSpecialists(memory), /will not invent quotes/);
});

test("non-jar businesses get coherent simulated offers, no jars", () => {
  const cases: [string, string][] = [
    ["I am a tailor. I need 200 units of fabric, under ₹300 each.", "Fabric"],
    ["I sell sarees. I need 500 sarees below ₹800 each.", "Sarees"],
    ["I make AI agents for small business. I need 20 clients under ₹5000 each.", "AI agents for small business"],
    ["I run a marketplace. I need 100 sellers under ₹1000 each.", "Marketplace"],
  ];
  for (const [story, label] of cases) {
    const memory = extractStoryDeterministic(story);
    assert.equal(memory.itemLabel, label, story);
    const result = runSpecialists(memory);
    assert.ok(result.best.landedPaise < memory.ceilingPaise, story);
    assert.equal(result.guard.trap.blocked, true, story);
    assert.ok(result.quotes.every((q) => q.itemLabel === label && q.simulated), story);
    assert.doesNotMatch(JSON.stringify(result.trace) + result.hindiSummary, /jar/i, story);
    assert.equal(result.pool.totalUnits, memory.quantity * 5, story);
  }
});
