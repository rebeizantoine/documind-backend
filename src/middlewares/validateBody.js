const AppError = require("../errors/AppError");

const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    const [issue] = result.error.issues;
    const field = issue.path.join(".");
    return next(
      new AppError(
        400,
        "VALIDATION_ERROR",
        field ? `${field}: ${issue.message}` : "Request body is required.",
      ),
    );
  }

  req.body = result.data;
  next();
};

module.exports = validateBody;
