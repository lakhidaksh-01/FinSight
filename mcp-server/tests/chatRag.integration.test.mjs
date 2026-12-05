import assert from "node:assert/strict";
import { after, test } from "node:test";

process.env.LLM_PROVIDER = "openai";
process.env.LLM_API_KEY = "test-llm-key";
process.env.EMBEDDING_API_URL = "https://embedding.test/v1/embeddings";
process.env.EMBEDDING_API_KEY = "test-embedding-key";
process.env.EMBEDDING_MODEL = "test-embedding-model";
process.env.EMBEDDING_DIMENSIONS = "3";
process.env.EMBEDDING_DOCUMENT_INPUT_TYPE = "passage";
process.env.EMBEDDING_QUERY_INPUT_TYPE = "query";
process.env.VAULT_ENCRYPTION_KEY = "a".repeat(64);
process.env.FINSIGHT_API_URL = "https://finsight.test";

const [
  { ChatService, isPersonalFinancialQuestion },
  { OpenAIAdapter },
  { KnowledgeChunk },
  { VaultSession },
  { encryptToken },
] = await Promise.all([
  import("../dist/chat/chatService.js"),
  import("../dist/chat/llm/openaiAdapter.js"),
  import("../dist/knowledge/knowledgeChunkModel.js"),
  import("../dist/vault/vaultModel.js"),
  import("../dist/vault/crypto.js"),
]);

const originalChat = OpenAIAdapter.prototype.chat;
const originalAggregate = KnowledgeChunk.aggregate;
const originalFindOne = VaultSession.findOne;
const originalFetch = globalThis.fetch;
const originalWarn = console.warn;
const observed = {
  adapterCalls: [],
  embeddingRequests: [],
  backendRequests: [],
  sessionLookups: [],
  retrievalMode: "results",
  replyMode: "normal",
  warnings: [],
};

OpenAIAdapter.prototype.chat = async function (messages, tools) {
  observed.adapterCalls.push({ messages, tools });
  assert.ok(tools.some((tool) => tool.name === "get_analytics_dashboard"));

  if (observed.replyMode === "financial" && !messages.some((message) => message.role === "tool")) {
    return {
      message: {
        role: "assistant",
        content: null,
        tool_calls: [
          {
            id: "call_analytics",
            name: "get_analytics_dashboard",
            arguments: "{}",
          },
        ],
      },
    };
  }

  if (observed.replyMode === "no-financial-tool") {
    return { message: { role: "assistant", content: "Unsupported generic answer" } };
  }

  return { message: { role: "assistant", content: "Mock assistant answer" } };
};

KnowledgeChunk.aggregate = async (pipeline) => {
  const vectorSearch = pipeline[0].$vectorSearch;
  assert.equal(vectorSearch.limit, 5);
  assert.equal(vectorSearch.path, "embedding");

  if (observed.retrievalMode === "error") {
    throw new Error("mock Atlas unavailable");
  }
  if (observed.retrievalMode === "empty") {
    return [];
  }
  return [
    {
      content: "Dashboard help reference",
      section: "Dashboard",
      score: 0.9,
    },
  ];
};

VaultSession.findOne = (filter) => {
  observed.sessionLookups.push(filter);
  return {
    lean: async () => ({
      sessionId: filter.sessionId,
      encryptedJwt: encryptToken("test-finance-jwt"),
      expiresAt: new Date(Date.now() + 60_000),
    }),
  };
};

globalThis.fetch = async (url, init) => {
  if (String(url) === process.env.EMBEDDING_API_URL) {
    const body = JSON.parse(init.body);
    observed.embeddingRequests.push(body);
    return new Response(
      JSON.stringify({
        data: body.input.map((_, index) => ({
          index,
          embedding: [0.1, 0.2, 0.3],
        })),
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }

  observed.backendRequests.push({ url: String(url), init });
  return new Response(
    JSON.stringify({
      success: true,
      data: { income: 100, expenses: 25, savings: 75 },
    }),
    { status: 200, headers: { "Content-Type": "application/json" } }
  );
};

console.warn = (...args) => observed.warnings.push(args);

after(() => {
  OpenAIAdapter.prototype.chat = originalChat;
  KnowledgeChunk.aggregate = originalAggregate;
  VaultSession.findOne = originalFindOne;
  globalThis.fetch = originalFetch;
  console.warn = originalWarn;
});

test("chat retrieves app context but uses authenticated tools for personal finances", async () => {
  const service = new ChatService();
  assert.equal(isPersonalFinancialQuestion("How much did I spend last month?"), true);
  assert.equal(isPersonalFinancialQuestion("Where can I see the dashboard?"), false);

  const appReply = await service.processMessage(
    [{ role: "user", content: "Where can I see the dashboard?" }],
    "chat-session-test"
  );
  assert.equal(appReply, "Mock assistant answer");
  assert.equal(observed.embeddingRequests.length, 1);
  assert.equal(observed.embeddingRequests[0].input_type, "query");
  const appSystemPrompt = observed.adapterCalls[0].messages.find(
    (message) => message.role === "system"
  ).content;
  assert.match(appSystemPrompt, /Dashboard help reference/);
  assert.match(appSystemPrompt, /authenticated FinSight tools/);
  assert.match(appSystemPrompt, /Never reveal internal filenames/);
  assert.match(appSystemPrompt, /plain language/);
  assert.match(appSystemPrompt, /Never invent numbers or capabilities/);

  observed.replyMode = "financial";
  const financialReply = await service.processMessage(
    [{ role: "user", content: "How much did I spend last month?" }],
    "chat-session-test"
  );
  assert.equal(financialReply, "Mock assistant answer");
  assert.equal(observed.embeddingRequests.length, 1);
  assert.equal(observed.backendRequests.length, 1);
  assert.match(observed.backendRequests[0].url, /\/api\/analytics\/dashboard$/);
  assert.equal(
    observed.backendRequests[0].init.headers.Authorization,
    "Bearer test-finance-jwt"
  );
  assert.equal(observed.sessionLookups[0].sessionId, "chat-session-test");
  const personalPrompt = observed.adapterCalls[1].messages.find(
    (message) => message.role === "system"
  ).content;
  assert.doesNotMatch(personalPrompt, /Retrieved FinSight frontend knowledge/);
  assert.ok(observed.adapterCalls[1].messages.some((message) => message.role === "tool"));

  observed.replyMode = "normal";
  observed.retrievalMode = "empty";
  await service.processMessage(
    [{ role: "user", content: "How do I view my dashboard?" }],
    "chat-session-test"
  );
  const emptyPrompt = observed.adapterCalls.at(-1).messages.find(
    (message) => message.role === "system"
  ).content;
  assert.doesNotMatch(emptyPrompt, /Retrieved FinSight frontend knowledge/);

  observed.retrievalMode = "error";
  const fallbackReply = await service.processMessage(
    [{ role: "user", content: "How do I find the budget page?" }],
    "chat-session-test"
  );
  assert.equal(fallbackReply, "Mock assistant answer");
  assert.equal(observed.warnings.length, 1);

  observed.replyMode = "no-financial-tool";
  const requestsBeforeGuard = observed.embeddingRequests.length;
  const guardedReply = await service.processMessage(
    [{ role: "user", content: "What are my expenses?" }],
    "chat-session-test"
  );
  assert.equal(
    guardedReply,
    "I couldn't retrieve your FinSight data to answer that. Please try again."
  );
  assert.equal(observed.embeddingRequests.length, requestsBeforeGuard);
});
