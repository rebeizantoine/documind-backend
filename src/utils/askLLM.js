const OpenAI = require("openai");

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Pricing (gpt-4o-mini)
 * input:  $0.15 / 1M tokens
 * output: $0.60 / 1M tokens
 */
const INPUT_PRICE = 0.15 / 1_000_000;
const OUTPUT_PRICE = 0.6 / 1_000_000;

// Optional safeguard to prevent sending huge context to the model
const MAX_CONTEXT_CHARS = 12000;

/**
 * Ask the LLM a question using retrieved context only.
 * Returns grounded answer + token usage + estimated cost.
 *
 * @param {string} question
 * @param {string} context
 * @returns {Promise<{
 *   answer: string,
 *   usage: {
 *     inputTokens: number,
 *     outputTokens: number,
 *     totalTokens: number,
 *     costUSD: number
 *   }
 * }>}
 */
const askLLM = async (question, context) => {
  try {
    // Basic input validation
    if (!question || typeof question !== "string" || !question.trim()) {
      throw new Error("Question is required");
    }

    if (!context || typeof context !== "string" || !context.trim()) {
      return {
        answer: "I don't know based on the provided information.",
        usage: {
          inputTokens: 0,
          outputTokens: 0,
          totalTokens: 0,
          costUSD: 0,
        },
      };
    }

    const safeQuestion = question.trim();
    const safeContext = context.trim().slice(0, MAX_CONTEXT_CHARS);

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `
You are a support AI assistant.

Rules:
- Answer ONLY from the provided context.
- Do NOT invent or assume missing facts.
- If the answer is not clearly in the context, reply exactly:
"I don't know based on the provided information."
- If the user asks for a summary of the document, first identify the document type and who or what it is about, then summarize the most important points clearly.
- Keep answers concise, clear, and well-structured.
`.trim(),
        },
        {
          role: "user",
          content: `Context:
${safeContext}

Question:
${safeQuestion}`,
        },
      ],
      max_tokens: 300,
      temperature: 0.2,
    });

    const answer =
      response.choices?.[0]?.message?.content?.trim() ||
      "I don't know based on the provided information.";

    const usage = response.usage || {};
    const inputTokens = usage.prompt_tokens || 0;
    const outputTokens = usage.completion_tokens || 0;

    const inputCost = inputTokens * INPUT_PRICE;
    const outputCost = outputTokens * OUTPUT_PRICE;
    const totalCost = inputCost + outputCost;

    console.log("🧠 LLM Usage:", {
      model: "gpt-4o-mini",
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + outputTokens,
      costUSD: Number(totalCost.toFixed(6)),
    });

    return {
      answer,
      usage: {
        inputTokens,
        outputTokens,
        totalTokens: inputTokens + outputTokens,
        costUSD: Number(totalCost.toFixed(6)),
      },
    };
  } catch (error) {
    console.error("LLM Error:", {
      message: error.message,
      name: error.name,
      status: error.status,
      code: error.code,
    });

    throw new Error("Failed to generate AI response");
  }
};

module.exports = askLLM;
