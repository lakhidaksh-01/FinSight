import { z } from "zod";
import { LlmAdapter, Message, ToolCall } from "./llm/types.js";
import { getLlmAdapter } from "./llm/adapterFactory.js";
import { TOOLS, executeTool } from "../tools/registry.js";
import { zodToJsonSchema } from "zod-to-json-schema";

function cleanSchema(schema: any): any {
  if (!schema || typeof schema !== "object") return schema;
  const out: any = {};
  let type = schema.type;
  if (Array.isArray(type)) type = type.find((t: string) => t !== "null") ?? "string";
  if (type) out.type = type;
  if (schema.description) out.description = schema.description;
  if (schema.enum) out.enum = schema.enum;
  if (schema.properties) {
    out.type = "object";
    out.properties = {};
    for (const [k, v] of Object.entries(schema.properties)) out.properties[k] = cleanSchema(v);
    if (Array.isArray(schema.required) && schema.required.length) out.required = schema.required;
  }
  if (schema.items) out.items = cleanSchema(schema.items);
  if (!out.type) out.type = "string";
  return out;
}

export interface ChatMessageRequest {
  messages: Message[];
  stream?: boolean;
}

export class ChatService {
  /**
   * Lazily resolve the LLM adapter so the module can be imported even when
   * LLM credentials are not yet configured (credentials come from .env).
   */
  private get adapter(): LlmAdapter {
    return getLlmAdapter();
  }

  private getToolDefinitions() {
    return TOOLS.map((t) => {
      const params = cleanSchema(zodToJsonSchema(z.object(t.inputSchema), { $refStrategy: "none" }));
      return {
        name: t.name,
        description: t.description,
        ...(Object.keys(params.properties || {}).length > 0 ? { parameters: params } : {}),
      };
    });
  }

  async processMessage(
    messages: Message[],
    sessionId: string,
    onStream?: (content: string) => void
  ): Promise<string | null> {
    const tools = this.getToolDefinitions();
    let currentMessages = [...messages];
    let toolCallsCount = 0;
    const MAX_TOOL_CALLS = 5;

    // Add system prompt if not present
    if (!currentMessages.some(m => m.role === "system")) {
      currentMessages.unshift({
        role: "system",
        content: `You are FinSight's finance assistant. 
Answer using ONLY the user's data from the provided tools. 
Never invent numbers. Decline unrelated or unsafe requests. 
Use the user's currency from their profile if available.`,
      });
    }

    while (toolCallsCount < MAX_TOOL_CALLS) {
      const response = await this.adapter.chat(currentMessages, tools);
      const assistantMessage = response.message;
      
      currentMessages.push({
          role: "assistant",
          content: assistantMessage.content ?? "",
          ...(assistantMessage.tool_calls?.length
            ? { tool_calls: assistantMessage.tool_calls }
            : {}),
      });

      if (!assistantMessage.tool_calls || assistantMessage.tool_calls.length === 0) {
        return assistantMessage.content;
      }

      toolCallsCount++;
      
      for (const tc of assistantMessage.tool_calls) {
          try {
              const result = await executeTool(tc.name, JSON.parse(tc.arguments), { sessionId });
              currentMessages.push({
                  role: "tool",
                  content: JSON.stringify(result),
                  tool_call_id: tc.id
              });
          } catch (error: any) {
              currentMessages.push({
                  role: "tool",
                  content: `Error executing tool ${tc.name}: ${error.message}`,
                  tool_call_id: tc.id
              });
          }
      }
    }

    return "I've reached the maximum number of tool calls. Please try a simpler request.";
  }
}

export const chatService = new ChatService();
