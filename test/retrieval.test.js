const assert = require("node:assert/strict");
const { test } = require("node:test");
const chunkText = require("../src/utils/chunkText");
const {
  cosineSimilarity,
  findTopChunks,
} = require("../src/utils/findTopChunks");

test("chunks overlap and cover every word", () => {
  assert.deepEqual(chunkText("a b c d e f g", { size: 4, overlap: 1 }), [
    "a b c d",
    "d e f g",
  ]);
});

test("text shorter than one chunk gives one chunk, and blank text none", () => {
  assert.deepEqual(chunkText("a b", { size: 4, overlap: 1 }), ["a b"]);
  assert.deepEqual(chunkText(" \n "), []);
});

test("an overlap that would never advance is refused", () => {
  assert.throws(() => chunkText("a b", { size: 2, overlap: 2 }), RangeError);
});

test("cosine similarity handles same, opposite, unrelated and zero vectors", () => {
  assert.equal(cosineSimilarity([1, 0], [2, 0]), 1);
  assert.equal(cosineSimilarity([1, 0], [-1, 0]), -1);
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
  assert.equal(cosineSimilarity([0, 0], [1, 1]), 0);
});

test("returns the best chunks first and respects topK", () => {
  const chunks = [
    { text: "far", embedding: [0, 1] },
    { text: "near", embedding: [1, 0] },
    { text: "middle", embedding: [1, 1] },
  ];
  assert.deepEqual(
    findTopChunks([1, 0], chunks, 2).map((c) => c.text),
    ["near", "middle"],
  );
});
