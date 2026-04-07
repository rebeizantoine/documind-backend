const chunkText = (text, chunkSize = 250) => {
  if (!text || typeof text !== "string") {
    return [];
  }

  const words = text.trim().split(/\s+/);

  if (!words.length) {
    return [];
  }

  const chunks = [];

  for (let i = 0; i < words.length; i += chunkSize) {
    const chunk = words
      .slice(i, i + chunkSize)
      .join(" ")
      .trim();

    if (chunk) {
      chunks.push(chunk);
    }
  }

  return chunks;
};

module.exports = chunkText;
