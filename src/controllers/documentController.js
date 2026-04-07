const fs = require("fs");
const Document = require("../models/Document");
const extractTextFromFile = require("../utils/extractTextFromFile");
const chunkText = require("../utils/chunkText");
const embedText = require("../utils/embedText");

const uploadDocument = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const filePath = req.file.path;
    const filename = req.file.originalname;

    const extractedText = await extractTextFromFile(filePath);

    if (!extractedText || !extractedText.trim()) {
      fs.unlinkSync(filePath);
      return res
        .status(400)
        .json({ message: "Could not extract text from file" });
    }

    const textChunks = chunkText(extractedText, 250);

    const chunksWithEmbeddings = [];
    for (const chunk of textChunks) {
      const embedding = await embedText(chunk);
      chunksWithEmbeddings.push({
        text: chunk,
        embedding,
      });
    }

    const document = await Document.create({
      filename,
      originalText: extractedText,
      chunks: chunksWithEmbeddings,
    });

    fs.unlinkSync(filePath);

    res.status(201).json({
      message: "Document uploaded and processed successfully",
      documentId: document._id,
      chunkCount: document.chunks.length,
    });
  } catch (error) {
    next(error);
  }
};

const listDocuments = async (req, res, next) => {
  try {
    const documents = await Document.find()
      .select("filename createdAt chunks")
      .sort({ createdAt: -1 });

    const formatted = documents.map((doc) => ({
      _id: doc._id,
      filename: doc.filename,
      createdAt: doc.createdAt,
      chunkCount: doc.chunks.length,
    }));

    res.json({ documents: formatted });
  } catch (error) {
    next(error);
  }
};

const deleteDocument = async (req, res, next) => {
  try {
    const deleted = await Document.findByIdAndDelete(req.params.id);

    if (!deleted) {
      return res.status(404).json({ message: "Document not found" });
    }

    res.json({ message: "Document deleted successfully" });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  uploadDocument,
  listDocuments,
  deleteDocument,
};
