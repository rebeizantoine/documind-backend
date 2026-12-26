const mongoose = require("mongoose");

const connectDB = (uri) =>
  mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });

module.exports = connectDB;
