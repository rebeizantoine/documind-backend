const cosineSimilarity = (a, b) => {
  if (a.length !== b.length) {
    throw new RangeError("Vectors must have the same length");
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const magnitude = Math.sqrt(normA) * Math.sqrt(normB);
  return magnitude === 0 ? 0 : dot / magnitude;
};

/** Returns the `topK` chunks closest to the query, best match first. */
const findTopChunks = (queryEmbedding, chunks, topK = 5) =>
  chunks
    .map(({ text, embedding }) => ({
      text,
      score: cosineSimilarity(queryEmbedding, embedding),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

module.exports = { cosineSimilarity, findTopChunks };
