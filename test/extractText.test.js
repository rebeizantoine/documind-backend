const assert = require("node:assert/strict");
const { test } = require("node:test");
const extractText = require("../src/utils/extractText");
const createPdf = require("./helpers/createPdf");

test("reads small PDFs wherever their bytes sit in shared memory", async () => {
  const pdf = createPdf("Refund policy");

  for (let i = 0; i < 200; i += 1) {
    // Shifts where the next Buffer lands in Node's shared memory pool.
    Buffer.from("x".repeat((i * 37) % 500));
    const text = await extractText({
      originalname: "small.pdf",
      buffer: Buffer.from(pdf),
    });
    assert.match(text, /Refund policy/);
  }
});
