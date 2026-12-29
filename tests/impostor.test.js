// The rules of Impostor. Run with: node --test
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "impostor/game.js"), "utf8");
const { dealRound, roundPoints } = vm.runInThisContext(`(() => { ${source}\nreturn { dealRound, roundPoints }; })()`);

test("Impostor: every word is played once before any comes back", () => {
  const counts = { animals: 3, food: 2 };
  const used = new Set();
  const play = () => {
    const { deck, wordIndex } = dealRound(4, counts, used);
    return `${deck}:${wordIndex}`;
  };
  assert.equal(new Set(Array.from({ length: 5 }, play)).size, 5);
  assert.equal(new Set(Array.from({ length: 5 }, play)).size, 5);
});

test("Impostor: running out of one deck keeps the memory of the others", () => {
  const used = new Set(["food:0"]);
  dealRound(3, { animals: 1 }, used);
  dealRound(3, { animals: 1 }, used);
  assert.ok(used.has("food:0"));
});

test("Impostor: anyone can be the impostor or start, whatever the group size", () => {
  for (const count of [3, 10]) {
    const impostors = new Set();
    const starters = new Set();
    for (let step = 0; step < count; step += 1) {
      const { impostor, starter } = dealRound(count, { animals: 5 }, new Set(), () => step / count);
      impostors.add(impostor);
      starters.add(starter);
    }
    assert.equal(impostors.size, count);
    assert.equal(starters.size, count);
  }
});

test("Impostor: points go to the winning side", () => {
  assert.deepEqual(roundPoints(4, 2, true), [1, 1, 0, 1]);
  assert.deepEqual(roundPoints(4, 2, false), [0, 0, 2, 0]);
});
