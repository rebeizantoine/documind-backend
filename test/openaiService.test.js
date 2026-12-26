const assert = require("node:assert/strict");
const { test } = require("node:test");
const createOpenAIService = require("../src/services/openaiService");

test("embeds in batches and keeps the input order", async () => {
  const batchSizes = [];
  const client = {
    embeddings: {
      create: async ({ input }) => {
        batchSizes.push(input.length);
        // Reversed on purpose: the order must come from `index`.
        const data = input.map((text, index) => ({
          index,
          embedding: [Number(text)],
        }));
        return { data: data.reverse() };
      },
    },
  };

  const texts = Array.from({ length: 250 }, (_, i) => String(i));
  const vectors = await createOpenAIService({ client }).embed(texts);

  assert.deepEqual(batchSizes, [100, 100, 50]);
  assert.deepEqual(
    vectors.map(([n]) => n),
    texts.map(Number),
  );
});

test("reports token usage and cost", async () => {
  const client = {
    chat: {
      completions: {
        create: async () => ({
          choices: [{ message: { content: " Hello " } }],
          usage: { prompt_tokens: 1_000_000, completion_tokens: 1_000_000 },
        }),
      },
    },
  };

  const result = await createOpenAIService({ client }).answer({
    question: "q",
    context: "c",
  });

  assert.equal(result.answer, "Hello");
  assert.equal(result.usage.totalTokens, 2_000_000);
  assert.equal(result.usage.costUSD, 0.75);
});

test("hides provider error details from the client", async (t) => {
  t.mock.method(console, "error", () => {});
  const client = {
    embeddings: {
      create: async () => {
        throw new Error("quota exceeded for org-secret");
      },
    },
  };

  await assert.rejects(createOpenAIService({ client }).embed(["a"]), {
    status: 502,
    code: "AI_UNAVAILABLE",
    message: "The AI provider could not complete the request.",
  });
});
