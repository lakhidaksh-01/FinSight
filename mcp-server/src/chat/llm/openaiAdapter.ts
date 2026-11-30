import OpenAI from "openai";
import { LlmAdapter, Message, ChatCompletionResponse, StreamResponse, ToolCall } from "./types.js";
import { env } from "../../config/env.js";

type ToolCallWithMetadata = ToolCall & {
  extra_content?: {
    google?: {
      thought_signature?: string;
    };
  };
};

export class OpenAIAdapter implements LlmAdapter {
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI({
      apiKey: env.llmApiKey,
      baseURL: env.llmBaseUrl,
    });
  }

  private toOpenAIMessages(messages: Message[]): OpenAI.Chat.Completions.ChatCompletionMessageParam[] {
    return messages.map((message): OpenAI.Chat.Completions.ChatCompletionMessageParam => {
      if (message.role === "assistant" && message.tool_calls?.length) {
        return {
          role: "assistant",
          content: message.content,
          tool_calls: message.tool_calls.map((toolCall) => {
            const metadata = (toolCall as ToolCallWithMetadata).extra_content;
            return Object.assign(
              {
                id: toolCall.id,
                type: "function" as const,
                function: {
                  name: toolCall.name,
                  arguments: toolCall.arguments,
                },
              },
              metadata ? { extra_content: metadata } : {}
            );
          }),
        };
      }

      if (message.role === "tool") {
        if (!message.tool_call_id) {
          throw new Error("Tool message is missing its tool call ID");
        }
        return {
          role: "tool",
          content: message.content,
          tool_call_id: message.tool_call_id,
        };
      }

      return {
        role: message.role,
        content: message.content,
      };
    });
  }

  async chat(messages: Message[], tools: any[]): Promise<ChatCompletionResponse> {
    const response = await this.client.chat.completions.create({
      model: env.llmModel,
      messages: this.toOpenAIMessages(messages),
      tools: tools.length > 0 ? tools.map(t => ({ type: "function", function: t })) : undefined,
    });

    const message = response.choices[0].message;
    const toolCalls: ToolCallWithMetadata[] = (message.tool_calls ?? []).map((tc) => {
      const metadata = (tc as typeof tc & ToolCallWithMetadata).extra_content;
      return {
        id: tc.id,
        name: (tc as { function: { name: string; arguments: string } }).function.name,
        arguments: (tc as { function: { name: string; arguments: string } }).function.arguments,
        ...(metadata ? { extra_content: metadata } : {}),
      };
    });
    return {
      message: {
        role: "assistant",
        content: message.content,
        tool_calls: toolCalls,
      },
    };
  }

  async *streamChat(messages: Message[], tools: any[]): AsyncGenerator<StreamResponse, void, unknown> {
    const stream = await this.client.chat.completions.create({
      model: env.llmModel,
      messages: this.toOpenAIMessages(messages),
      tools: tools.length > 0 ? tools.map(t => ({ type: "function", function: t })) : undefined,
      stream: true,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0].delta;
      if (delta.content || delta.tool_calls) {
        yield {
          content: delta.content ?? undefined,
          tool_calls: delta.tool_calls?.map(tc => {
            const metadata = (tc as typeof tc & ToolCallWithMetadata).extra_content;
            return {
              id: tc.id || "",
              name: tc.function?.name || "",
              arguments: tc.function?.arguments || "",
              ...(metadata ? { extra_content: metadata } : {}),
            };
          }),
          done: false,
        };
      }
    }
    yield { done: true };
  }
}
