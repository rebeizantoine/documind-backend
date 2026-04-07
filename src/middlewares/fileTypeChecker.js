const path = require("path");

const allowedExtensions = [".pdf", ".txt"];

const fileTypeChecker = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();

  if (!allowedExtensions.includes(ext)) {
    return cb(new Error("Only PDF and TXT files are allowed"));
  }

  cb(null, true);
};

module.exports = fileTypeChecker;
