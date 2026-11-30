/*
 * chatService
 * -----------
 * Talks to the MCP server chat endpoints:
 *   POST /chat/session/start   { token }         -> { chatToken, expiresIn }
 *   POST /chat/session/refresh (Bearer chatToken)-> { chatToken, expiresIn }
 *   POST /chat/session/end     (Bearer chatToken)-> { message }
 *   POST /chat/message         (Bearer chatToken)-> { message: { role, content } }
 *
 * Base URL from VITE_MCP_BASE_URL (mirrors the VITE_API_BASE_URL convention).
 * With no environment variable the client talks to the local MCP server
 * running on port 4000 during development.
 */

import axios from "axios";

export const MCP_BASE_URL =
  import.meta.env.VITE_MCP_BASE_URL || "http://localhost:4000";

const chatApi = axios.create({
  baseURL: MCP_BASE_URL,
  timeout: 20000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

/*
 * Attach the in-memory chat token (Bearer) to every chat request. The token
 * lives only in React state, never in localStorage.
 */
export const setChatAuthorization = (token) => {
  if (token) {
    chatApi.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete chatApi.defaults.headers.common.Authorization;
  }
};

export const chatService = {
  async startSession(finSightJwt) {
    const response = await chatApi.post("/chat/session/start", {
      token: finSightJwt,
    });
    return response.data;
  },

  async refreshSession() {
    const response = await chatApi.post("/chat/session/refresh");
    return response.data;
  },

  async endSession() {
    // Best-effort: the session may already be gone on the server.
    try {
      await chatApi.post("/chat/session/end");
    } catch (error) {
      // Ignored on purpose.
    }
  },

  async sendMessage(messages) {
    const last = messages[messages.length - 1];
    const response = await chatApi.post("/chat/message", {
      messages,
      message: last?.content,
      history: messages.slice(0, -1),
    });
    return response.data;
  },
};

export default chatService;
