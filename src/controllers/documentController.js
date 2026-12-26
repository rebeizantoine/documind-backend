const AppError = require("../errors/AppError");

const createDocumentController = ({ documentService }) => ({
  upload: async (req, res) => {
    if (!req.file) {
      throw new AppError(400, "FILE_REQUIRED", "No file uploaded.");
    }

    const document = await documentService.create({
      userId: req.userId,
      file: req.file,
    });

    res.status(201).json({
      success: true,
      message: "Document uploaded and processed successfully",
      documentId: document._id,
      chunkCount: document.chunks.length,
    });
  },

  list: async (req, res) => {
    const documents = await documentService.list(req.userId);
    res.json({ success: true, documents });
  },

  remove: async (req, res) => {
    await documentService.remove({
      userId: req.userId,
      documentId: req.params.id,
    });
    res.json({ success: true, message: "Document deleted successfully" });
  },

  ask: async (req, res) => {
    const result = await documentService.ask({
      userId: req.userId,
      ...req.body,
    });
    res.json({ success: true, ...result });
  },
});

module.exports = createDocumentController;
