const { z } = require("zod");

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(0).max(65535).default(8000),
  MONGODB_URI: z.string().min(1),
  OPENAI_API_KEY: z.string().min(1),
  JWT_SECRET: z.string().min(32, "must be at least 32 characters"),
  JWT_EXPIRES_IN: z
    .string()
    .regex(/^\d+[smhd]$/, "must look like 15m, 1h or 7d")
    .default("1h"),
  CORS_ORIGINS: z
    .string()
    .default("http://localhost:3000")
    .transform((value) =>
      value
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(1),
});

/**
 * Validates configuration once, at startup, so a missing variable stops the
 * deploy instead of failing on the first request that needs it.
 */
const loadEnv = (source = process.env) => {
  const result = schema.safeParse({
    ...source,
    // Names used by earlier versions, so existing deployments keep working.
    PORT: source.PORT ?? source.port,
    MONGODB_URI: source.MONGODB_URI ?? source.MONGODB_URL2,
  });

  if (!result.success) {
    // Report names and reasons only. Values may be secrets.
    const details = result.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${details}`);
  }

  return Object.freeze(result.data);
};

module.exports = { loadEnv };
