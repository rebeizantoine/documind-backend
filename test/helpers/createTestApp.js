const mongoose = require("mongoose");
const request = require("supertest");
const createApp = require("../../src/app");
const { loadEnv } = require("../../src/config/env");
const Document = require("../../src/models/Document");
const User = require("../../src/models/User");

const BASE_URI =
  process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/documind-test";

/**
 * Predictable stand-in for OpenAI: each vector counts a few keywords, so tests
 * can say which chunk should rank first.
 */
const KEYWORDS = ["refund", "shipping", "warranty"];
const createFakeAI = () => {
  const calls = { embed: [], answer: [] };
  return {
    calls,
    async embed(texts) {
      calls.embed.push(texts);
      return texts.map((text) => [
        ...KEYWORDS.map((word) => text.toLowerCase().split(word).length - 1),
        0.01,
      ]);
    },
    async answer(input) {
      calls.answer.push(input);
      return {
        answer: "fake answer",
        usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2, costUSD: 0 },
      };
    },
  };
};

/** Connects to a database of its own, because test files run in parallel. */
const connectTestDb = async (name) => {
  await mongoose.connect(BASE_URI, {
    dbName: `documind-test-${name}`,
    serverSelectionTimeoutMS: 3000,
  });
  await mongoose.connection.dropDatabase();
  await Promise.all([User.init(), Document.init()]);
  await Promise.all([User.createIndexes(), Document.createIndexes()]);
};

const disconnectTestDb = async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
};

const createTestApp = ({ ai = createFakeAI() } = {}) => {
  const env = loadEnv({
    NODE_ENV: "test",
    MONGODB_URI: BASE_URI,
    OPENAI_API_KEY: "unused-in-tests",
    JWT_SECRET: "test-only-secret-that-is-long-enough",
  });
  return { app: createApp({ env, ai }), ai, env };
};

const PASSWORD = "correct horse battery";

const signUp = async (app, email) => {
  const res = await request(app)
    .post("/api/auth/register")
    .send({ email, password: PASSWORD });
  return { token: res.body.token, id: res.body.user.id };
};

const uploadText = (app, token, text, filename = "policy.txt") =>
  request(app)
    .post("/api/documents/upload")
    .auth(token, { type: "bearer" })
    .attach("file", Buffer.from(text), filename);

module.exports = {
  PASSWORD,
  connectTestDb,
  createTestApp,
  disconnectTestDb,
  signUp,
  uploadText,
};
