const mongoose = require("mongoose");

// Chunks are always read and deleted with their document, so they are embedded
// rather than kept in their own collection. See "Design decisions" in README.
const chunkSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    embedding: { type: [Number], required: true },
  },
  { _id: false },
);

const documentSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    filename: { type: String, required: true },
    chunks: { type: [chunkSchema], default: [] },
  },
  { timestamps: true },
);

// Serves the document list: one owner's documents, newest first.
documentSchema.index({ owner: 1, createdAt: -1 });

module.exports = mongoose.model("Document", documentSchema);
