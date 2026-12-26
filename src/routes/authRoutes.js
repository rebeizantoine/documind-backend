const express = require("express");
const { z } = require("zod");
const validateBody = require("../middlewares/validateBody");

// bcrypt ignores everything after 72 bytes, so longer passwords are refused
// instead of being cut short silently.
const newPassword = z
  .string()
  .min(12, "must be at least 12 characters")
  .refine((value) => Buffer.byteLength(value) <= 72, "is too long");

const email = z.string().trim().toLowerCase().pipe(z.email("is not valid"));

const registerSchema = z.object({ email, password: newPassword });
const loginSchema = z.object({ email, password: z.string().min(1).max(200) });

const createAuthRoutes = ({ controller, limiters }) => {
  const router = express.Router();

  router.use(limiters.auth);
  router.post("/register", validateBody(registerSchema), controller.register);
  router.post("/login", validateBody(loginSchema), controller.login);

  return router;
};

module.exports = createAuthRoutes;
