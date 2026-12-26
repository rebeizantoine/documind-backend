const { rateLimit } = require("express-rate-limit");

const createLimiter = ({ windowMs, limit, keyGenerator }) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    ...(keyGenerator && { keyGenerator }),
    message: {
      success: false,
      code: "RATE_LIMITED",
      message: "Too many requests. Please try again later.",
    },
  });

const MINUTE = 60 * 1000;
const byUser = (req) => req.userId;

/**
 * Sign-in is limited per IP. Routes that spend OpenAI credit are limited per
 * user, so people behind one shared IP don't use up each other's allowance.
 */
const createRateLimiters = () => ({
  auth: createLimiter({ windowMs: 15 * MINUTE, limit: 20 }),
  upload: createLimiter({ windowMs: MINUTE, limit: 5, keyGenerator: byUser }),
  ask: createLimiter({ windowMs: MINUTE, limit: 10, keyGenerator: byUser }),
});

module.exports = createRateLimiters;
