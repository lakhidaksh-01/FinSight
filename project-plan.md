# FinSight MCP + Chatbot — Project Plan

## Goal
Upgrade `mcp-server/` into a production-ready Express (Node.js, TypeScript) service that:
1. Lets external AI tools (ChatGPT, Claude, etc.) connect to FinSight via standard MCP OAuth.
2. Hosts the backend for FinSight's own in-app chatbot, using any LLM provider via env config.
3. Adds a chatbot widget to the frontend connected to this service.

When finished, I should only need to fill in `.env` values (LLM provider, model, API key, URLs, secrets) and run it. It will be deployed on Render.

## Hard Rules
- Do NOT modify anything in `backend-v1/`. Use only its existing HTTP APIs (see `api-inventory.md`).
- In `frontend/`, only add the chat widget and the minimal hooks needed for chat session start/refresh/end on login/logout.
- Never store user passwords. Never log tokens, JWTs, or passwords.
- The FinSight JWT must never be sent to external AI tools, the LLM, or the browser by the MCP server.
- Keep the existing 14 read-only tools. Do not expose auth routes, bulk DELETE, or system routes as tools.

## Architecture Overview
- `mcp-server/` becomes one Express app with these parts:
  - **Tool registry**: the 14 tools defined once, shared by the MCP transport and the chatbot.
  - **Vault**: stores each user's FinSight JWT, encrypted with AES-256-GCM, in MongoDB (separate database via `MONGODB_URI`, not the backend's collections).
  - **OAuth server** for external AI tools.
  - **Chat session service** for FinSight's own chatbot.
  - **Chat service** with a pluggable LLM adapter layer.
- Every tool call: validate MCP/chat token → look up session → decrypt FinSight JWT from vault → call backend-v1 with `Authorization: Bearer <FinSight JWT>`.
- If backend-v1 returns 401 (FinSight JWT expired), delete that vault session and return an auth error so the client re-authenticates.

## Part 1 — MCP Authentication (External AI Tools)
Implement MCP-spec-compliant OAuth 2.1:
- Discovery endpoints: `/.well-known/oauth-authorization-server` and `/.well-known/oauth-protected-resource`.
- Dynamic Client Registration endpoint (required by ChatGPT and other MCP clients).
- Authorization Code flow with PKCE (S256 only).
- `/authorize` serves a login page styled like FinSight's login (email + password).
- On submit, MCP server calls backend-v1 `POST /api/auth/login`. On success, store the returned FinSight JWT encrypted in the vault, linked to a new session. Discard the password immediately.
- `/token` issues:
  - MCP access token: 15-minute expiry.
  - Refresh token: rotating, stored hashed, revocable.
- Revocation endpoint to end a session (deletes vault entry).
- Rate-limit the login and token endpoints.
- MCP transport: Streamable HTTP at `/mcp`, requiring a valid MCP access token. Return `401` with the correct `WWW-Authenticate` header when missing/expired so clients trigger OAuth.

## Part 2 — FinSight Chatbot Sessions
FinSight's own chatbot must not ask for credentials again.
- Endpoint `POST /chat/session/start`: frontend sends the logged-in user's FinSight JWT once. MCP server verifies it by calling backend-v1 `GET /api/profile`. If valid, store it encrypted in the vault and return a chat token.
- Chat token: 5-minute expiry, scoped only to chat endpoints.
- Endpoint `POST /chat/session/refresh`: frontend calls this every ~4 minutes while the user is logged in to get a new 5-minute chat token. Old token is invalidated.
- Endpoint `POST /chat/session/end`: called on FinSight logout; deletes the vault entry and invalidates tokens.
- If the user closes the tab or the session expires, refresh stops and the chat token dies within 5 minutes; clean up expired sessions automatically (MongoDB TTL index).
- If the FinSight JWT expires (backend returns 401), end the chat session and tell the frontend to stop the chatbot.

## Part 3 — Chatbot Backend (inside mcp-server)
- Endpoint `POST /chat/message`: requires a valid chat token. Accepts the user message and recent conversation history.
- Runs an LLM tool-calling loop using the shared tool registry (max 5 tool calls per message).
- LLM adapter layer with one common interface, selected by env:
  - `LLM_PROVIDER`: `openai` (also covers any OpenAI-compatible API via `LLM_BASE_URL`), `anthropic`, `gemini`.
  - `LLM_MODEL`, `LLM_API_KEY`, optional `LLM_BASE_URL`.
  - Adding a new provider should only require one new adapter file.
- System prompt: the assistant is FinSight's finance assistant, answers using only the user's data from tools, never invents numbers, declines unrelated or unsafe requests, uses the user's currency from their profile.
- Stream responses to the frontend if the chosen provider supports it; otherwise return the full reply.
- Rate-limit chat messages per user.

## Part 4 — Frontend Chat Widget
- Floating chat button on all logged-in pages, opening a chat panel.
- On FinSight login: call `/chat/session/start` with the user's JWT, store only the chat token in memory (not localStorage).
- Auto-refresh the chat token every ~4 minutes while logged in.
- On FinSight logout or session expiry: call `/chat/session/end`, clear chat state, hide the widget.
- Show loading states, errors, and a friendly message if the chat session ends.
- Match the existing frontend's styling and component conventions.
- MCP server URL comes from a frontend env variable following the frontend's existing env naming convention.

## Part 5 — Config, Docs, Testing
- `mcp-server/.env.example` with all variables and comments:
  `PORT`, `MCP_PUBLIC_URL`, `FINSIGHT_API_URL`, `ALLOWED_ORIGINS`, `MONGODB_URI`, `VAULT_ENCRYPTION_KEY`, `TOKEN_SIGNING_SECRET`, `LLM_PROVIDER`, `LLM_MODEL`, `LLM_API_KEY`, `LLM_BASE_URL`.
- Frontend `.env.example` entry for the MCP server URL.
- CORS restricted to `ALLOWED_ORIGINS`.
- `GET /health` endpoint for Render.
- Render-ready: `build` and `start` scripts, port from env.
- README: architecture summary, setup, env explanation, how to generate secrets, how to connect ChatGPT/Claude as an MCP connector, how to deploy on Render.

## Out of Scope (Later)
- RAG. Keep the chat service structured so a retrieval step can be added before the LLM call later.
- Write tools (create expense/income/budget/goal). Keep the tool registry easy to extend.

## Execution Instructions
Work in phases, in this order:
1. Restructure into Express + shared tool registry + MongoDB vault.
2. OAuth for external AI tools + `/mcp` transport.
3. Chat session start/refresh/end.
4. Chat message endpoint + LLM adapters.
5. Frontend chat widget.
6. Env examples, README, final review.

After each phase: type-check, build, test what you can, then give a short summary before continuing. Ask me only if something is truly unclear. At the end, give a final summary with exact run instructions and a list of env values I need to fill in.