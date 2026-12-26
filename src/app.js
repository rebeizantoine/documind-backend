const path = require("node:path");
const cors = require("cors");
const express = require("express");
const helmet = require("helmet");
const mongoose = require("mongoose");
const morgan = require("morgan");
const swaggerUi = require("swagger-ui-express");
const YAML = require("yamljs");

const createAuthController = require("./controllers/authController");
const createDocumentController = require("./controllers/documentController");
const { errorMiddleware, notFound } = require("./middlewares/errorMiddleware");
const createRateLimiters = require("./middlewares/rateLimiters");
const requireAuth = require("./middlewares/requireAuth");
const createAskRoutes = require("./routes/askRoutes");
const createAuthRoutes = require("./routes/authRoutes");
const createDocumentRoutes = require("./routes/documentRoutes");
const createAuthService = require("./services/authService");
const createDocumentService = require("./services/documentService");
const createTokenService = require("./services/tokenService");

const openapi = YAML.load(path.join(__dirname, "../docs/openapi.yaml"));

/**
 * Builds the app without opening a port or a database connection. The AI
 * service is passed in, so tests run the real HTTP stack without calling OpenAI.
 */
const createApp = ({ env, ai }) => {
  const tokens = createTokenService({
    secret: env.JWT_SECRET,
    expiresIn: env.JWT_EXPIRES_IN,
  });
  const authController = createAuthController({
    authService: createAuthService({ tokens }),
  });
  const documentController = createDocumentController({
    documentService: createDocumentService({ ai }),
  });
  const limiters = createRateLimiters();
  const authenticated = requireAuth(tokens);

  const app = express();

  // Rate limiting needs the real client IP, which the host's proxy forwards.
  app.set("trust proxy", env.TRUST_PROXY_HOPS);

  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGINS }));
  app.use(express.json({ limit: "20kb" }));
  if (env.NODE_ENV !== "test") app.use(morgan("combined"));

  app.get("/api/health", (req, res) => {
    const ready = mongoose.connection.readyState === 1;
    res.status(ready ? 200 : 503).json({
      status: ready ? "ok" : "unavailable",
      message: "DocuMind API is running",
    });
  });

  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openapi));
  app.use(
    "/api/auth",
    createAuthRoutes({ controller: authController, limiters }),
  );
  app.use(
    "/api/documents",
    authenticated,
    createDocumentRoutes({ controller: documentController, limiters }),
  );
  app.use(
    "/api/ask",
    authenticated,
    createAskRoutes({ controller: documentController, limiters }),
  );

  app.use(notFound);
  app.use(errorMiddleware);

  return app;
};

module.exports = createApp;
