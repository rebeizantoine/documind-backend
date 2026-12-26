const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const request = require("supertest");
const {
  connectTestDb,
  createTestApp,
  disconnectTestDb,
  signUp,
  uploadText,
} = require("./helpers/createTestApp");

before(() => connectTestDb("documents"));
after(disconnectTestDb);

const list = (app, token) =>
  request(app).get("/api/documents").auth(token, { type: "bearer" });
const ask = (app, token, body) =>
  request(app).post("/api/ask").auth(token, { type: "bearer" }).send(body);
const remove = (app, token, id) =>
  request(app).delete(`/api/documents/${id}`).auth(token, { type: "bearer" });

/** A small but real one-page PDF. */
const createPdf = (text) => {
  const stream = `BT /F1 12 Tf 20 100 Td (${text}) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((body, i) => {
    const offset = pdf.length;
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });
  const xref = pdf.length;
  const rows = offsets
    .map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`)
    .join("");
  pdf += `xref\n0 6\n0000000000 65535 f \n${rows}`;
  pdf += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return pdf;
};

test("uploads, lists, answers with sources, and deletes", async () => {
  const { app, ai } = createTestApp();
  const { token } = await signUp(app, "flow@example.com");
  const filler = "word ".repeat(260);

  const uploaded = await uploadText(
    app,
    token,
    `shipping takes five days ${filler} refund within thirty days`,
  );
  assert.equal(uploaded.status, 201);
  assert.equal(uploaded.body.chunkCount, 2);
  const { documentId } = uploaded.body;

  const listed = await list(app, token);
  assert.equal(listed.body.documents.length, 1);
  assert.equal(listed.body.documents[0].filename, "policy.txt");
  assert.equal(listed.body.documents[0].chunkCount, 2);
  assert.equal(listed.body.documents[0].chunks, undefined);

  const answered = await ask(app, token, {
    documentId,
    question: "What is the refund policy?",
  });
  assert.equal(answered.status, 200);
  assert.equal(answered.body.answer, "fake answer");
  assert.match(answered.body.sources[0].text, /refund within thirty days/);
  assert.equal(answered.body.sources[0].filename, "policy.txt");
  assert.match(ai.calls.answer[0].context, /^\[Chunk 1\]/);

  assert.equal((await remove(app, token, documentId)).status, 200);
  assert.equal((await list(app, token)).body.documents.length, 0);
});

test("extracts text from a real PDF", async () => {
  const { app, ai } = createTestApp();
  const { token } = await signUp(app, "pdf@example.com");

  const res = await uploadText(app, token, createPdf("Refund policy"), "a.pdf");

  assert.equal(res.status, 201);
  assert.match(ai.calls.embed[0][0], /Refund policy/);
});

test("a user can't list, query or delete another user's document", async () => {
  const { app, ai } = createTestApp();
  const owner = await signUp(app, "owner@example.com");
  const other = await signUp(app, "other@example.com");
  const { body } = await uploadText(app, owner.token, "refund secret");
  const { documentId } = body;

  assert.deepEqual((await list(app, other.token)).body.documents, []);

  const asked = await ask(app, other.token, { documentId, question: "refund?" });
  assert.equal(asked.status, 404);
  assert.equal(ai.calls.answer.length, 0);

  assert.equal((await remove(app, other.token, documentId)).status, 404);
  assert.equal((await list(app, owner.token)).body.documents.length, 1);
});

test("refuses files it can't use, before paying for embeddings", async () => {
  const { app, ai } = createTestApp();
  const cases = [
    ["wrong extension", "x", "virus.exe", 400],
    ["not really a PDF", "plain text", "fake.pdf", 422],
    ["broken PDF", "%PDF-1.4 broken", "broken.pdf", 422],
    ["binary named .txt", "a\0b", "binary.txt", 422],
    ["blank file", "  \n ", "blank.txt", 422],
    ["over 5 MB", "a".repeat(5 * 1024 * 1024 + 1), "big.txt", 413],
    ["too much text", "word ".repeat(120_000), "long.txt", 413],
  ];

  for (const [i, [name, content, filename, status]] of cases.entries()) {
    // A user each, so the upload limit doesn't interfere.
    const { token } = await signUp(app, `bad${i}@example.com`);
    const res = await uploadText(app, token, content, filename);
    assert.equal(res.status, status, name);
    assert.equal(res.body.success, false, name);
  }

  assert.equal(ai.calls.embed.length, 0);
});

test("the largest accepted document fits in MongoDB", async () => {
  const embed = async (texts) =>
    texts.map(() => Array.from({ length: 1536 }, () => Math.random()));
  const { app } = createTestApp({ ai: { embed } });
  const { token } = await signUp(app, "largest@example.com");

  // 84,040 three-byte-character words: 400 chunks and about 1M characters.
  const res = await uploadText(app, token, `${"語".repeat(10)} `.repeat(84_040));

  assert.equal(res.status, 201);
  assert.equal(res.body.chunkCount, 400);
});

test("validates questions and ids", async () => {
  const { app } = createTestApp();
  const { token } = await signUp(app, "validate@example.com");

  const blank = await ask(app, token, { documentId: "x", question: "  " });
  assert.equal(blank.status, 400);
  const long = await ask(app, token, {
    documentId: "x",
    question: "a".repeat(1001),
  });
  assert.equal(long.status, 400);
  const badId = await ask(app, token, { documentId: "x", question: "hi" });
  assert.equal(badId.status, 404);
  assert.equal((await remove(app, token, "x")).status, 404);
});

test("unexpected errors don't leak details", async (t) => {
  t.mock.method(console, "error", () => {});
  const embed = async () => {
    throw new Error("connection string: secret");
  };
  const { app } = createTestApp({ ai: { embed } });
  const { token } = await signUp(app, "boom@example.com");

  const res = await uploadText(app, token, "refund");

  assert.equal(res.status, 500);
  assert.deepEqual(res.body, {
    success: false,
    code: "INTERNAL_ERROR",
    message: "Internal server error",
  });
});

test("one user reaching the upload limit doesn't block another", async () => {
  const { app } = createTestApp();
  const busy = await signUp(app, "busy@example.com");
  const calm = await signUp(app, "calm@example.com");

  const statuses = [];
  for (let i = 0; i < 6; i += 1) {
    statuses.push((await uploadText(app, busy.token, "refund")).status);
  }

  assert.deepEqual(statuses, [201, 201, 201, 201, 201, 429]);
  assert.equal((await uploadText(app, calm.token, "refund")).status, 201);
});

test("health check is public and unknown routes return JSON", async () => {
  const { app } = createTestApp();
  assert.equal((await request(app).get("/api/health")).status, 200);

  const missing = await request(app).get("/nope");
  assert.equal(missing.status, 404);
  assert.equal(missing.body.code, "NOT_FOUND");
});
