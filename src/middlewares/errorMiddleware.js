const multer = require("multer");
const AppError = require("../errors/AppError");

const toAppError = (err) => {
  if (err instanceof AppError) return err;

  if (err instanceof multer.MulterError) {
    return err.code === "LIMIT_FILE_SIZE"
      ? new AppError(413, "FILE_TOO_LARGE", "File exceeds the 5 MB limit.")
      : new AppError(400, "INVALID_UPLOAD", "Invalid file upload.");
  }

  if (err.type === "entity.parse.failed") {
    return new AppError(400, "INVALID_JSON", "Request body is not valid JSON.");
  }

  if (err.type === "entity.too.large") {
    return new AppError(413, "BODY_TOO_LARGE", "Request body is too large.");
  }

  return null;
};

const notFound = (req, res, next) =>
  next(new AppError(404, "NOT_FOUND", "Route not found."));

// Express identifies error handlers by their four arguments.
// eslint-disable-next-line no-unused-vars
const errorMiddleware = (err, req, res, next) => {
  const known = toAppError(err);

  // Unexpected errors are logged in full but never sent to the client.
  if (!known) console.error(err);

  res.status(known?.status ?? 500).json({
    success: false,
    code: known?.code ?? "INTERNAL_ERROR",
    message: known?.message ?? "Internal server error",
  });
};

module.exports = { errorMiddleware, notFound };
