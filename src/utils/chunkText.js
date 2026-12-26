/**
 * Splits text into chunks of `size` words. Neighbouring chunks share `overlap`
 * words, so a sentence cut at a boundary is still whole in one of them.
 */
const chunkText = (text, { size = 250, overlap = 40 } = {}) => {
  if (overlap < 0 || overlap >= size) {
    throw new RangeError("overlap must be at least 0 and smaller than size");
  }

  const words = text.split(/\s+/).filter(Boolean);
  const chunks = [];

  for (let start = 0; start < words.length; start += size - overlap) {
    chunks.push(words.slice(start, start + size).join(" "));
    if (start + size >= words.length) break;
  }

  return chunks;
};

module.exports = chunkText;
