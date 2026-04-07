const cosineSimilarity = require("compute-cosine-similarity");
//Measures how close two vectors are

const findTopChunks = (queryEmbedding, chunks, topK = 5) => {
  return chunks
    .map((chunk) => ({
      text: chunk.text,
      score: cosineSimilarity(queryEmbedding, chunk.embedding),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
};

module.exports = findTopChunks;
