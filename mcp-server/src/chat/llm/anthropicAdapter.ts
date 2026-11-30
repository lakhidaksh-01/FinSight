import Anthropic from "@anthropic-ai/sdk";
import { LlmAdapter, Message, ChatCompletionResponse, StreamResponse, ToolCall } from "./types.js";
import { env } from "../../config/env.js";

export class AnthropicAdapter implements LlmAdapter {
  private client: Anthropic;

  constructor() {
    this.client = new Anthropic({
      apiKey: env.llmApiKey,
      baseURL: env.llmBaseUrl,
    });
  }

  async chat(messages: Message[], tools: any[]): Promise<ChatCompletionResponse> {
    const system = messages.find(m => m.role === "system")?.content;
    const chatMessages = messages.filter(m => m.role !== "system");

    const response = await this.client.messages.create({
      model: env.llmModel,
      max_tokens: 4096,
      system,
      messages: chatMessages.map(m => {
        if (m.role === "tool") {
          return {
            role: "user",
            content: [{ type: "tool_result", tool_use_id: m.tool_call_id!, content: m.content }],
          };
        }
        if (m.role === "assistant" && m.tool_call_id) {
            // This is tricky because Anthropic expects tool_use in the assistant message
            // For simplicity in this common interface, we might need to store tool calls
            // But let's try to map it based on common patterns.
            // If it's just a text content assistant message, it's fine.
            return { role: "assistant", content: m.content };
        }
        return { role: m.role as "user" | "assistant", content: m.content };
      }) as any,
      tools: tools.map(t => ({
        name: t.name,
        description: t.description,
        input_schema: {
          type: "object",
          properties: t.parameters.properties,
          required: t.parameters.required,
        },
      })),
    });

    const content = response.content;
    const textPart = content.find(c => c.type === "text");
    const toolParts = content.filter(c => c.type === "tool_use");

    return {
      message: {
        role: "assistant",
        content: textPart?.type === "text" ? textPart.text : null,
        tool_calls: toolParts.map(tp => ({
          id: (tp as any).id,
          name: (tp as any).name,
          arguments: JSON.stringify((tp as any).input),
        })),
      },
    };
  }

  async *streamChat(messages: Message[], tools: any[]): AsyncGenerator<StreamResponse, void, unknown> {
    const system = messages.find(m => m.role === "system")?.content;
    const chatMessages = messages.filter(m => m.role !== "system");

    const stream = this.client.messages.stream({
      model: env.llmModel,
      max_tokens: 4096,
      system,
      messages: chatMessages.map(m => {
        if (m.role === "tool") {
            return {
              role: "user",
              content: [{ type: "tool_result", tool_use_id: m.tool_call_id!, content: m.content }],
            };
        }
        return { role: m.role as "user" | "assistant", content: m.content };
      }) as any,
      tools: tools.map(t => ({
        name: t.name,
        description: t.description,
        input_schema: {
          type: "object",
          properties: t.parameters.properties,
          required: t.parameters.required,
        },
      })),
    });

    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        yield { content: event.delta.text, done: false };
      }
      // Tool use in streaming is complex with Anthropic SDK, usually involves multiple events.
      // For brevity and focus, standard tool calling is prioritized.
      // If tool use is detected in stream, it's often better to wait for the full block or use the specific stream handlers.
    }
    
    // Final tool calls if any
    const finalMsg = await stream.finalMessage();
    const toolParts = finalMsg.content.filter(c => c.type === "tool_use");
    if (toolParts.length > 0) {
        yield {
            tool_calls: toolParts.map(tp => ({
                id: (tp as any).id,
                name: (tp as any).name,
                arguments: JSON.stringify((tp as any).input),
            })),
            done: false
        };
    }

    yield { done: true };
  }
}
