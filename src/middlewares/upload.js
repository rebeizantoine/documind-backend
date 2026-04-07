const multer = require("multer");
const fs = require("fs");
const fileTypeChecker = require("./fileTypeChecker");

const uploadDir = "uploads";
const maxFileSize = 5 * 1024 * 1024; // 5MB

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  fileFilter: fileTypeChecker,
  limits: {
    fileSize: maxFileSize,
  },
});

module.exports = upload;
