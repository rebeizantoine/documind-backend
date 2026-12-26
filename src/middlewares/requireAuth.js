const AppError = require("../errors/AppError");

const requireAuth = (tokens) => (req, res, next) => {
  const [scheme, token] = (req.get("authorization") ?? "").split(" ");

  if (scheme.toLowerCase() !== "bearer" || !token) {
    return next(new AppError(401, "UNAUTHENTICATED", "Sign in to continue."));
  }

  try {
    req.userId = tokens.verify(token);
  } catch {
    return next(
      new AppError(401, "INVALID_TOKEN", "Session is invalid or has expired."),
    );
  }

  next();
};

module.exports = requireAuth;
