const mongoose = require("mongoose");

const chunkSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: true,
    },
    embedding: {
      type: [Number],
      required: true,
    },
  },
  //Schema Options
  { _id: false },
  //Because your chunks are:not independent documents, not updated individually
);

const documentSchema = new mongoose.Schema(
  {
    filename: {
      type: String,
      required: true,
    },
    originalText: {
      type: String,
      required: true,
    },
    chunks: {
      type: [chunkSchema],
      default: [],
    },
  },
  //Schema Options
  { timestamps: true },
);

module.exports = mongoose.model("Document", documentSchema);
