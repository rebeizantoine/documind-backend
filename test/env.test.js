const assert = require("node:assert/strict");
const { test } = require("node:test");
const { loadEnv } = require("../src/config/env");

const valid = {
  MONGODB_URI: "mongodb://localhost/x",
  OPENAI_API_KEY: "key",
  JWT_SECRET: "a".repeat(32),
};

test("reads PORT, and the names used by earlier versions", () => {
  assert.equal(loadEnv({ ...valid, PORT: "9000" }).PORT, 9000);

  const legacy = loadEnv({
    OPENAI_API_KEY: "key",
    JWT_SECRET: valid.JWT_SECRET,
    MONGODB_URL2: "mongodb://legacy/x",
    port: "7000",
  });
  assert.equal(legacy.PORT, 7000);
  assert.equal(legacy.MONGODB_URI, "mongodb://legacy/x");
});

test("names the bad variable without printing its value", () => {
  assert.throws(
    () => loadEnv({ ...valid, JWT_SECRET: "hunter2" }),
    (error) =>
      error.message.includes("JWT_SECRET") && !error.message.includes("hunter2"),
  );
});

test("splits CORS_ORIGINS into a list", () => {
  const { CORS_ORIGINS } = loadEnv({
    ...valid,
    CORS_ORIGINS: "https://a.com, https://b.com",
  });
  assert.deepEqual(CORS_ORIGINS, ["https://a.com", "https://b.com"]);
});
