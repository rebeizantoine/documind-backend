require("dotenv").config();

const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const swaggerUi = require("swagger-ui-express");
const YAML = require("yamljs");
const connectDB = require("./config/db");

const swaggerDocument = YAML.load("./docs/openapi.yaml"); // adjust path if needed

// Routes
const documentRoutes = require("./routes/documentRoutes");
const askRoutes = require("./routes/askRoutes");

// Middleware
const errorMiddleware = require("./middlewares/errorMiddleware");

const app = express();

// ─────────────────────────────────────────
// Core Middlewares
// ─────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(morgan("combined"));

// ─────────────────────────────────────────
// Health Check
// ─────────────────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({ message: "SupportRAG API is running" });
});

// ─────────────────────────────────────────
// Routes
// ─────────────────────────────────────────
app.use("/api/documents", documentRoutes);
app.use("/api/ask", askRoutes);
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

/* ----------- Error Middleware (ALWAYS LAST) ----------- */

app.use(errorMiddleware);

// ─────────────────────────────────────────
// Start Server
// ─────────────────────────────────────────
app.set("trust proxy", 1);

let server;
const port = process.env.port;

const startServer = async () => {
  try {
    await connectDB(); // ✅ DB FIRST

    server = app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
};

startServer();

/* ----------- Graceful Shutdown ----------- */

const shutdown = () => {
  console.log("Shutting down server...");

  server.close(() => {
    console.log("All connections closed");
    process.exit(0);
  });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

/* ----------- Process Errors ----------- */

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Promise Rejection:", reason);
});

process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err);
});
