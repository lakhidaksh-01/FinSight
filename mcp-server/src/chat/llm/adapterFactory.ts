import { LlmAdapter } from "./types.js";
import { OpenAIAdapter } from "./openaiAdapter.js";
import { AnthropicAdapter } from "./anthropicAdapter.js";
import { GeminiAdapter } from "./geminiAdapter.js";
import { env } from "../../config/env.js";

export function getLlmAdapter(): LlmAdapter {
  switch (env.llmProvider.toLowerCase()) {
    case "openai":
      return new OpenAIAdapter();
    case "anthropic":
      return new AnthropicAdapter();
    case "gemini":
      return new GeminiAdapter();
    default:
      throw new Error(`Unsupported LLM provider: ${env.llmProvider}`);
  }
}
