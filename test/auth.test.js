const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const jwt = require("jsonwebtoken");
const request = require("supertest");
const User = require("../src/models/User");
const {
  PASSWORD,
  connectTestDb,
  createTestApp,
  disconnectTestDb,
  signUp,
} = require("./helpers/createTestApp");

before(() => connectTestDb("auth"));
after(disconnectTestDb);

const post = (app, path, body) => request(app).post(path).send(body);
const list = (app, token) =>
  request(app).get("/api/documents").auth(token, { type: "bearer" });

test("registers, signs in, and never returns the password hash", async () => {
  const { app } = createTestApp();

  const registered = await post(app, "/api/auth/register", {
    email: " Ana@Example.com ",
    password: PASSWORD,
  });
  assert.equal(registered.status, 201);
  assert.equal(registered.body.user.email, "ana@example.com");
  assert.ok(!JSON.stringify(registered.body).includes("$2"));

  const loggedIn = await post(app, "/api/auth/login", {
    email: "ana@example.com",
    password: PASSWORD,
  });
  assert.equal(loggedIn.status, 200);
  assert.equal((await list(app, loggedIn.body.token)).status, 200);

  const stored = await User.findOne({ email: "ana@example.com" });
  assert.equal(stored.passwordHash, undefined);
});

test("two sign-ups at once with one email create one account", async () => {
  const { app } = createTestApp();
  const body = { email: "race@example.com", password: PASSWORD };

  const responses = await Promise.all([
    post(app, "/api/auth/register", body),
    post(app, "/api/auth/register", body),
  ]);

  assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
});

test("a wrong password and an unknown email look the same", async () => {
  const { app } = createTestApp();
  await signUp(app, "known@example.com");

  const wrong = await post(app, "/api/auth/login", {
    email: "known@example.com",
    password: "wrong password",
  });
  const unknown = await post(app, "/api/auth/login", {
    email: "unknown@example.com",
    password: "wrong password",
  });

  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.deepEqual(wrong.body, unknown.body);
});

test("refuses query operators and weak passwords", async () => {
  const { app } = createTestApp();

  const injection = await post(app, "/api/auth/login", {
    email: { $ne: null },
    password: { $ne: null },
  });
  assert.equal(injection.status, 400);

  const weak = await post(app, "/api/auth/register", {
    email: "weak@example.com",
    password: "short",
  });
  assert.equal(weak.status, 400);
});

test("refuses missing, expired, forged and unsigned tokens", async () => {
  const { app, env } = createTestApp();
  const { id } = await signUp(app, "tokens@example.com");

  assert.equal((await request(app).get("/api/documents")).status, 401);

  const bad = {
    expired: jwt.sign({}, env.JWT_SECRET, { subject: id, expiresIn: -10 }),
    forged: jwt.sign({}, "some-other-secret", { subject: id }),
    unsigned: jwt.sign({}, "", { subject: id, algorithm: "none" }),
  };
  for (const [name, token] of Object.entries(bad)) {
    assert.equal((await list(app, token)).status, 401, name);
  }
});

test("limits repeated sign-in attempts", async () => {
  const { app } = createTestApp();
  let last;
  for (let i = 0; i < 21; i += 1) {
    last = await post(app, "/api/auth/login", {});
  }
  assert.equal(last.status, 429);
  assert.equal(last.body.code, "RATE_LIMITED");
});
