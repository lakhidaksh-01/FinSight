import { GoogleGenerativeAI, Part } from "@google/generative-ai";
import { LlmAdapter, Message, ChatCompletionResponse, StreamResponse, ToolCall } from "./types.js";
import { env } from "../../config/env.js";

export class GeminiAdapter implements LlmAdapter {
  private genAI: GoogleGenerativeAI;

  constructor() {
    this.genAI = new GoogleGenerativeAI(env.llmApiKey);
  }

  async chat(messages: Message[], tools: any[]): Promise<ChatCompletionResponse> {
    const model = this.genAI.getGenerativeModel({
      model: env.llmModel,
      tools: tools.length > 0 ? [{ functionDeclarations: tools }] : undefined,
    });

    const systemInstruction = messages.find(m => m.role === "system")?.content;
    const history = messages.filter(m => m.role !== "system" && m !== messages[messages.length - 1]);
    const latest = messages[messages.length - 1];

    const chat = model.startChat({
        history: history.map(m => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content }] as Part[],
        })),
        systemInstruction,
    });

    const result = await chat.sendMessage(latest.content);
    const response = await result.response;
    const candidate = response.candidates?.[0];
    const parts = candidate?.content.parts || [];
    
    const textPart = parts.find(p => p.text);
    const functionCalls = parts.filter(p => p.functionCall);

    return {
      message: {
        role: "assistant",
        content: textPart?.text || null,
        tool_calls: functionCalls.map((fc, i) => ({
          id: `call_${Date.now()}_${i}`,
          name: fc.functionCall!.name,
          arguments: JSON.stringify(fc.functionCall!.args),
        })),
      },
    };
  }

  async *streamChat(messages: Message[], tools: any[]): AsyncGenerator<StreamResponse, void, unknown> {
    const model = this.genAI.getGenerativeModel({
      model: env.llmModel,
      tools: tools.length > 0 ? [{ functionDeclarations: tools }] : undefined,
    });

    const systemInstruction = messages.find(m => m.role === "system")?.content;
    const history = messages.filter(m => m.role !== "system" && m !== messages[messages.length - 1]);
    const latest = messages[messages.length - 1];

    const chat = model.startChat({
        history: history.map(m => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content }] as Part[],
        })),
        systemInstruction,
    });

    const result = await chat.sendMessageStream(latest.content);

    for await (const chunk of result.stream) {
      const parts = chunk.candidates?.[0].content.parts || [];
      const text = parts.map(p => p.text).filter(Boolean).join("");
      const functionCalls = parts.filter(p => p.functionCall);

      if (text || functionCalls.length > 0) {
        yield {
          content: text || undefined,
          tool_calls: functionCalls.map((fc, i) => ({
            id: `call_${Date.now()}_${i}`,
            name: fc.functionCall!.name,
            arguments: JSON.stringify(fc.functionCall!.args),
          })),
          done: false,
        };
      }
    }
    yield { done: true };
  }
}
