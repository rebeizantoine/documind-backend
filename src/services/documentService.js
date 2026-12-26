const mongoose = require("mongoose");
const AppError = require("../errors/AppError");
const Document = require("../models/Document");
const chunkText = require("../utils/chunkText");
const extractText = require("../utils/extractText");
const { findTopChunks } = require("../utils/findTopChunks");

// MongoDB rejects documents over 16 MB, and a 1,536-number embedding takes
// about 21 KB. These limits keep the largest accepted upload under that, and
// cap what a single upload can cost.
const MAX_TEXT_LENGTH = 1_000_000;
const MAX_CHUNKS = 400;
const TOP_K = 5;

const notFound = () =>
  new AppError(404, "DOCUMENT_NOT_FOUND", "Document not found.");

/**
 * Every query filters by owner. Another user's document looks exactly like one
 * that doesn't exist, so ids can't be probed.
 */
const ownedBy = (userId, documentId) => {
  if (!mongoose.isValidObjectId(documentId)) throw notFound();
  return { _id: documentId, owner: userId };
};

const createDocumentService = ({ ai }) => ({
  async create({ userId, file }) {
    const text = await extractText(file);
    const chunks = chunkText(text);

    if (chunks.length === 0) {
      throw new AppError(422, "EMPTY_FILE", "No text was found in this file.");
    }

    if (text.length > MAX_TEXT_LENGTH || chunks.length > MAX_CHUNKS) {
      throw new AppError(
        413,
        "DOCUMENT_TOO_LONG",
        "This document has too much text to process.",
      );
    }

    const embeddings = await ai.embed(chunks);

    return Document.create({
      owner: userId,
      filename: file.originalname,
      chunks: chunks.map((chunk, i) => ({
        text: chunk,
        embedding: embeddings[i],
      })),
    });
  },

  // Counted in the database, so embeddings aren't loaded just to list files.
  list: (userId) =>
    Document.aggregate([
      { $match: { owner: new mongoose.Types.ObjectId(userId) } },
      { $sort: { createdAt: -1 } },
      {
        $project: {
          filename: 1,
          createdAt: 1,
          chunkCount: { $size: "$chunks" },
        },
      },
    ]),

  async remove({ userId, documentId }) {
    const { deletedCount } = await Document.deleteOne(
      ownedBy(userId, documentId),
    );
    if (deletedCount === 0) throw notFound();
  },

  async ask({ userId, documentId, question }) {
    const document = await Document.findOne(ownedBy(userId, documentId)).lean();
    if (!document) throw notFound();

    const [queryEmbedding] = await ai.embed([question]);
    const topChunks = findTopChunks(queryEmbedding, document.chunks, TOP_K);
    const context = topChunks
      .map((chunk, i) => `[Chunk ${i + 1}]\n${chunk.text}`)
      .join("\n\n");

    const { answer, usage } = await ai.answer({ question, context });

    return {
      documentId: document._id,
      answer,
      usage,
      sources: topChunks.map(({ text, score }) => ({
        filename: document.filename,
        text,
        score,
      })),
    };
  },
});

module.exports = createDocumentService;
