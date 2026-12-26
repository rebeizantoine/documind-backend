const path = require("node:path");
const multer = require("multer");
const AppError = require("../errors/AppError");

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set([".pdf", ".txt"]);

const upload = multer({
  // Files are small and only needed while text is extracted, so they stay in
  // memory. Nothing is left on disk when a request fails.
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1, fields: 0 },
  fileFilter: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(extension)) {
      return cb(
        new AppError(
          400,
          "UNSUPPORTED_FILE_TYPE",
          "Only PDF and TXT files are allowed.",
        ),
      );
    }

    cb(null, true);
  },
});

module.exports = upload;
