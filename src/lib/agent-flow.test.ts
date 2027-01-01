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
  assert.deepEqual(result.trace.map((t) => t.agent), ["Kito", "Echo", "Pico", "Moss", "Aster", "Tally"]);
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

test("ceiling at or above ₹15.40 does not falsely claim Aster blocked Shree", () => {
  const memory = { ...extractStoryDeterministic("1000 jars below 15 rupaye"), ceilingPaise: 1600 };
  const result = runSpecialists(memory);
  assert.equal(result.guard.trap.blocked, false);
  assert.doesNotMatch(result.trace.find((t) => t.agent === "Aster")!.detail, /blocked above/);
  assert.doesNotMatch(result.hindiSummary, /Aster ne rok diya/);
});

test("unknown facts are asked, never invented", () => {
  const memory = extractStoryDeterministic("I run a small business and need help growing.");
  assert.equal(memory.quantity, 0);
  assert.equal(memory.ceilingPaise, 0);
  assert.equal(memory.itemLabel, "Not told yet");
  assert.throws(() => runSpecialists(memory), /will not invent quotes/);
});

test("seeded fabric quote is exact; unseeded trades refuse invented quotes and pools", () => {
  const fabric = extractStoryDeterministic("I am a tailor. I need 500 units of fabric, under ₹120 each.");
  const result = runSpecialists(fabric);
  assert.equal(result.quotes.length, 1);
  assert.equal(result.best.landedPaise, 11120);
  assert.equal(result.saving.totalPaise, 440000);
  assert.equal(result.pool.founderCount, 0);
  assert.equal(result.pool.totalUnits, 500);
  assert.doesNotMatch(JSON.stringify(result.trace) + result.hindiSummary, /jar|pool ke saath/i);
  for (const story of [
    "I sell sarees. I need 500 sarees below ₹800 each.",
    "I make AI agents for small business. I need 20 clients under ₹5000 each.",
    "I run a marketplace. I need 100 sellers under ₹1000 each.",
  ]) {
    assert.throws(() => runSpecialists(extractStoryDeterministic(story)), /will not invent partners or prices/, story);
  }
});
