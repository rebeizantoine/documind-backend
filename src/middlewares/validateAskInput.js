/**
 * @desc    Validate /api/ask request body
 * @access  Middleware
 *
 * Rules:
 * - question must exist
 * - question must be a string
 * - question must not be empty after trimming
 * - question must not exceed 1000 characters
 */
const validateAskInput = (req, res, next) => {
  const { question } = req.body;

  if (typeof question !== "string") {
    return res.status(400).json({
      success: false,
      error: "Invalid 'question'. It must be a non-empty string.",
    });
  }

  const trimmedQuestion = question.trim();

  if (!trimmedQuestion) {
    return res.status(400).json({
      success: false,
      error: "Invalid 'question'. It must be a non-empty string.",
    });
  }

  if (trimmedQuestion.length > 1000) {
    return res.status(400).json({
      success: false,
      error: "Question too long. Maximum allowed length is 1000 characters.",
    });
  }

  /**
   * Replace original input with trimmed version
   * so controller receives clean data.
   */
  req.body.question = trimmedQuestion;

  next();
};

module.exports = validateAskInput;
