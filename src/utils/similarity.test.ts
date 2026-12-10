import test from "node:test";
import assert from "node:assert/strict";
import { cosineSimilarity } from "./similarity";

test("cosineSimilarity handles identical, orthogonal, and empty vectors", () => {
  assert.equal(Math.round(cosineSimilarity([1, 2, 3], [1, 2, 3]) * 1000) / 1000, 1);
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
  assert.equal(cosineSimilarity([], []), 0);
  assert.equal(cosineSimilarity([1, 0], [1, 0, 1]), 0);
});
