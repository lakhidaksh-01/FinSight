export type Role = "system" | "user" | "assistant" | "tool";

export interface Message {
  role: Role;
  content: string;
  tool_call_id?: string;
  tool_calls?: ToolCall[];
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: string;
}

export interface ChatCompletionResponse {
  message: {
    role: "assistant";
    content: string | null;
    tool_calls?: ToolCall[];
  };
}

export interface StreamResponse {
  content?: string;
  tool_calls?: ToolCall[];
  done: boolean;
}

export interface LlmAdapter {
  chat(messages: Message[], tools: any[]): Promise<ChatCompletionResponse>;
  streamChat(messages: Message[], tools: any[]): AsyncGenerator<StreamResponse, void, unknown>;
}
