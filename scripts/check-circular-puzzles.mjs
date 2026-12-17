import assert from "node:assert/strict";
import { build } from "esbuild";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const bundle = await build({
  stdin: {
    contents: 'export { generateRdnPuzzle } from "./src/app/core/game/phaser/catalogues/v012/catalog.builder.ts"; export { PuzzleEngine } from "./src/app/core/game/phaser/puzzle.engine.ts";',
    resolveDir: root,
    sourcefile: "circular-check.ts",
    loader: "ts",
  },
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
  logLevel: "silent",
});
const { generateRdnPuzzle, PuzzleEngine } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].contents).toString("base64")}`);
const engine = new PuzzleEngine();
let checked = 0;

const checkElementalMix = (level) => {
  if (!level.circularQueueElements) return;
  assert.equal(level.circularQueueElements.length, level.circularQueues.length);
  level.circularQueues.forEach((queue, slot) => {
    const elements = level.circularQueueElements[slot];
    assert.equal(elements.length, queue.length);
    const elemental = elements.filter(Boolean).length;
    const numeric = queue.filter((operator) => typeof operator === "number").length;
    assert.ok(queue.every((operator, index) => typeof operator === "number" || elements[index] === null));
    if (elemental && numeric > 1) assert.ok(elemental < numeric, `Level ${level.number}, slot ${slot}: missing normal gems`);
  });
};

const published = JSON.parse(await readFile(resolve(root, "src/assets/rnd/catalogues/v012/levels.json"), "utf8"));
const adventures = published.filter((level) => level.variant === "persistent");
assert.equal(adventures.length, 450);
for (const level of adventures) {
  checkElementalMix(level);
  const length = level.positions <= 5 ? 3 : level.positions <= 7 ? 4 : 5;
  assert.equal(level.circularQueues.length, level.positions);
  for (const queue of level.circularQueues) {
    assert.equal(queue.length, length);
    assert.equal(new Set(queue).size, queue.length);
    const numeric = queue.filter((value) => typeof value === "number");
    assert.ok(Math.abs(numeric.filter((value) => value > 0).length - numeric.filter((value) => value < 0).length) <= 1);
  }
  let state = engine.createInitialState(level);
  for (const move of level.solutionMoves) {
    if (state.won) break;
    const clockwise = ((move.rotation - state.rotation) % level.positions + level.positions) % level.positions;
    if (clockwise) state = engine.apply(level, state, { type: "ROTATE", direction: clockwise <= level.positions / 2 ? "CW" : "CCW", steps: clockwise <= level.positions / 2 ? clockwise : level.positions - clockwise });
    state = engine.apply(level, state, { type: "IMPULSE" });
  }
  assert.ok(state.won, `Adventure ${level.number}`);
}

for (const [difficulty, positions] of [["EASY", 4], ["NORMAL", 6], ["HARD", 8], ["EXPERT", 9]]) {
  for (const seed of [0, 1, 12345, 987654]) {
    for (const effectsEnabled of [false, true]) {
      const level = generateRdnPuzzle("adventure", difficulty, seed, positions, effectsEnabled);
      assert.equal(level.variant, "persistent");
      const queues = level.circularQueues;
      checkElementalMix(level);
      assert.equal(queues.length, positions);
      const length = positions <= 5 ? 3 : positions <= 7 ? 4 : 5;
      for (const queue of queues) {
        assert.equal(queue.length, length);
        assert.equal(new Set(queue).size, queue.length);
        const numeric = queue.filter((value) => typeof value === "number");
        assert.ok(Math.abs(numeric.filter((value) => value > 0).length - numeric.filter((value) => value < 0).length) <= 1);
      }
      let state = engine.createInitialState(level);
      for (const move of level.solutionMoves) {
        if (state.won) break;
        const clockwise = ((move.rotation - state.rotation) % positions + positions) % positions;
        if (clockwise) state = engine.apply(level, state, { type: "ROTATE", direction: clockwise <= positions / 2 ? "CW" : "CCW", steps: clockwise <= positions / 2 ? clockwise : positions - clockwise });
        const source = engine.getInnerIndex(level, move.outerIndex, state.rotation);
        // Effects can resolve a target early and advance the active phase; the replay outcome remains authoritative.
        if (!effectsEnabled) assert.equal(engine.getInnerValue(level, state, source), move.operator, `${difficulty}/${positions}/${seed}/effects=${effectsEnabled} move=${state.impulses} source=${source}`);
        state = engine.apply(level, state, { type: "IMPULSE" });
      }
      assert.ok(state.won, `${difficulty}/${positions}/${seed}/effects=${effectsEnabled}`);
      checked += 1;
    }
  }
}
console.info(`[RDN] ${adventures.length} published Adventure queue sets and ${checked} Free boards checked successfully.`);
