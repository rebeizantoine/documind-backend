require("dotenv").config({ quiet: true });

const mongoose = require("mongoose");
const createApp = require("./app");
const connectDB = require("./config/db");
const { loadEnv } = require("./config/env");
const User = require("./models/User");
const createOpenAIService = require("./services/openaiService");

const SHUTDOWN_TIMEOUT_MS = 10_000;

const start = async () => {
  const env = loadEnv();
  await connectDB(env.MONGODB_URI);
  // Accept sign-ups only once the unique email index exists.
  await User.init();

  const app = createApp({
    env,
    ai: createOpenAIService({ apiKey: env.OPENAI_API_KEY }),
  });
  const server = app.listen(env.PORT, (error) => {
    if (error) {
      console.error("Failed to listen:", error.message);
      process.exit(1);
    }
    console.log(`Server running on port ${server.address().port}`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down`);
    // Don't let one stuck request hold up a deploy forever.
    setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
};

start().catch((error) => {
  console.error("Failed to start:", error.message);
  process.exit(1);
});
