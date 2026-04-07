const mongoose = require("mongoose");
const Document = require("../models/Document");
const embedText = require("../utils/embedText");
const findTopChunks = require("../utils/cosineSearch");
const askLLM = require("../utils/askLLM");

/**
 * @desc    Ask a question against a specific uploaded document
 * @route   POST /api/ask
 * @access  Private or Protected (recommended for SaaS)
 *
 * Expected body:
 * {
 *   "documentId": "abc123",
 *   "question": "What does the document say?"
 * }
 *
 * Flow:
 * 1. Read documentId + question from request body
 * 2. Validate inputs
 * 3. Fetch only the target document from database
 * 4. Extract valid chunks from that document
 * 5. Generate embedding for the incoming question
 * 6. Find the most relevant chunks using cosine similarity
 * 7. Build context from top chunks
 * 8. Send question + context to LLM
 * 9. Return final answer with source chunks
 */
const askQuestion = async (req, res, next) => {
  try {
    const { documentId, question } = req.body;

    if (!documentId || !question || !question.trim()) {
      return res.status(400).json({
        success: false,
        error: "documentId and question are required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(documentId)) {
      return res.status(400).json({
        success: false,
        error: "Invalid documentId.",
      });
    }

    /**
     * Fetch only the requested document.
     */
    const document = await Document.findById(documentId);

    if (!document) {
      return res.status(404).json({
        success: false,
        error: "Document not found.",
      });
    }

    /**
     * Extract only valid chunks from this document.
     */
    const validChunks = (document.chunks || [])
      .filter(
        (chunk) =>
          chunk &&
          typeof chunk.text === "string" &&
          chunk.text.trim() !== "" &&
          Array.isArray(chunk.embedding) &&
          chunk.embedding.length > 0,
      )
      .map((chunk) => ({
        text: chunk.text,
        embedding: chunk.embedding,
        filename: document.filename || "Unknown file",
        documentId: document._id,
      }));

    if (!validChunks.length) {
      return res.status(404).json({
        success: false,
        error: "No valid chunks available for this document.",
      });
    }

    /**
     * Generate embedding for the user's question.
     */
    const questionEmbedding = await embedText(question);

    if (!Array.isArray(questionEmbedding) || questionEmbedding.length === 0) {
      return res.status(500).json({
        success: false,
        error: "Failed to generate question embedding.",
      });
    }

    /**
     * Retrieve top 5 most relevant chunks from THIS document only.
     */
    const topChunks = findTopChunks(questionEmbedding, validChunks, 5);

    if (!topChunks || !topChunks.length) {
      return res.status(404).json({
        success: false,
        error: "No relevant chunks found for this document.",
      });
    }

    /**
     * Build context for the LLM.
     * Using chunk labels helps the model summarize better.
     */
    const context = topChunks
      .map((chunk, index) => `[Chunk ${index + 1}]\n${chunk.text}`)
      .join("\n\n");

    /**
     * Ask the LLM using retrieved context.
     */
    const llmResult = await askLLM(question, context);

    return res.status(200).json({
      success: true,
      documentId: document._id,
      answer: llmResult.answer,
      usage: llmResult.usage,
      sources: topChunks.map((chunk) => ({
        filename: chunk.filename,
        text: chunk.text,
        score: chunk.score,
      })),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { askQuestion };
