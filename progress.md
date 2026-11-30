# FinSight MCP + Chatbot — Progress

**Current Phase:** Phase 6 Complete (Config, docs, final review)  
**Last Updated:** 2026-11-28

---

## What Was Built (Phase 1)

1. **Express Service Skeleton (`mcp-server/src/app.ts`, `mcp-server/src/index.ts`, `mcp-server/src/config/env.ts`)**
   - Configured Express with `helmet`, `cors` (restricted to `ALLOWED_ORIGINS`), JSON/URL-encoded body parsing (1 MB limit), `trust proxy`, 404 handler, and a safe global error handler.
   - Added `GET /` (service status ping) and `GET /health` (reports `200 healthy` when MongoDB is connected, `503 unhealthy` when disconnected).
   - Graceful `SIGINT` / `SIGTERM` shutdown disconnecting MongoDB cleanly.

2. **MongoDB Vault with AES-256-GCM Encryption (`mcp-server/src/db/mongo.ts`, `mcp-server/src/vault/`)**
   - `crypto.ts`: `encryptToken` and `decryptToken` using AES-256-GCM (`iv:authTag:ciphertext`) with a 32-byte `VAULT_ENCRYPTION_KEY` (64-char hex or base64).
   - `vaultModel.ts`: Mongoose `VaultSession` model in `vault_sessions` collection with a MongoDB TTL index on `expiresAt` for automatic cleanup of expired sessions.
   - `vaultService.ts`: `createVaultSession`, `getDecryptedJwt`, `touchVaultSession`, and `deleteVaultSession`.

3. **Backend HTTP Client with Automatic 401 Session Cleanup (`mcp-server/src/backend/finsightClient.ts`)**
   - `callBackend` forwards the decrypted FinSight JWT as `Authorization: Bearer <token>` to `FINSIGHT_API_URL`.
   - `executeWithSession` looks up and decrypts the FinSight JWT from the vault, calls `backend-v1`, and automatically deletes the vault session if `backend-v1` returns `401`.

4. **Shared Read-Only Tool Registry (`mcp-server/src/tools/registry.ts`)**
   - Centralized all 14 read-only FinSight tools with Zod input schemas and shared `executeWithSession` handlers.

---

## What Was Built (Phase 2)

1. **OAuth 2.1 Discovery & Dynamic Client Registration (`mcp-server/src/oauth/oauthRouter.ts`, `mcp-server/src/oauth/oauthModels.ts`)**
   - `GET /.well-known/oauth-authorization-server` (RFC 8414) and `GET /.well-known/oauth-protected-resource` (RFC 9728).
   - `POST /register` (RFC 7591) storing clients in MongoDB (`oauth_clients` collection), supporting `none` and `client_secret_post`.

2. **Authorization Code Flow with PKCE S256 (`mcp-server/src/oauth/loginTemplate.ts`, `mcp-server/src/oauth/oauthRouter.ts`)**
   - `GET /authorize` validates OAuth + PKCE (`S256` only) parameters and renders a FinSight-styled HTML login form.
   - `POST /authorize` (rate-limited: 20 req / 15 min) authenticates against `backend-v1` `POST /api/auth/login`, discards the password immediately, stores the FinSight JWT encrypted in the MongoDB vault, and redirects with a 5-minute single-use authorization code (stored SHA-256 hashed in `oauth_codes`).

3. **Token Issuance, Rotating Refresh Tokens, & Revocation (`mcp-server/src/oauth/tokenUtils.ts`, `mcp-server/src/oauth/oauthRouter.ts`)**
   - `POST /token` (rate-limited: 20 req / 15 min) verifies PKCE `S256` and issues a 15-minute signed MCP access token (`TOKEN_SIGNING_SECRET`) + a rotating refresh token (stored SHA-256 hashed in `oauth_refresh_tokens`, 7-day TTL).
   - `POST /revoke` (RFC 7009) revokes refresh/access tokens and deletes the linked `VaultSession`.

4. **Streamable HTTP `/mcp` Transport (`mcp-server/src/mcp/mcpRouter.ts`, `mcp-server/src/mcp/mcpAuthMiddleware.ts`)**
   - `requireMcpAuth` validates the Bearer MCP access token and verifies the linked `VaultSession` exists; returns `401` with `WWW-Authenticate: Bearer resource_metadata="..."` when missing/invalid/expired.
   - `POST /mcp` connects a per-request `McpServer` (registered with all 14 read-only tools from the shared registry) to `StreamableHTTPServerTransport` in stateless mode; `GET /mcp` and `DELETE /mcp` return `405` in stateless mode.

5. **Verification**
   - `npm run typecheck` (`tsc --noEmit`) passed with 0 errors.
   - `npm run build` (`tsc`) compiled cleanly to `mcp-server/dist/`.

---

## Files Added / Modified (Phase 2)

- **Modified:**
  - `mcp-server/package.json` & `mcp-server/package-lock.json` (added `express-rate-limit`, `jsonwebtoken`, `@types/jsonwebtoken`)
  - `mcp-server/src/config/env.ts` (added `mcpPublicUrl` and `tokenSigningSecret`)
  - `mcp-server/src/app.ts` (mounted `createOAuthRouter()` and `createMcpRouter()`, updated Helmet CSP `formAction` for OAuth redirects)
  - `progress.md`
- **Added:**
  - `mcp-server/src/oauth/oauthModels.ts`
  - `mcp-server/src/oauth/tokenUtils.ts`
  - `mcp-server/src/oauth/loginTemplate.ts`
  - `mcp-server/src/oauth/oauthRouter.ts`
  - `mcp-server/src/mcp/mcpAuthMiddleware.ts`
  - `mcp-server/src/mcp/mcpRouter.ts`
- **Untouched:** `backend-v1/` and `frontend/` were not modified.

---

## What Was Built (Phase 3)

1. **Vault & Token Extensions (`mcp-server/src/vault/vaultModel.ts`, `mcp-server/src/vault/vaultService.ts`, `mcp-server/src/oauth/tokenUtils.ts`)**
   - Added `chatJti` to `VaultSession` so refreshing a chat token immediately invalidates the previous token.
   - Added `signChatToken` (5-minute expiry, `typ: "chat"`) and `verifyChatToken` reusing `TOKEN_SIGNING_SECRET`.

2. **Chat Auth Middleware (`mcp-server/src/chat/chatAuthMiddleware.ts`)**
   - `requireChatAuth` validates `Authorization: Bearer <chatToken>`, verifies `typ === "chat"`, checks that the `VaultSession` exists (`sessionType: "chat"`), is not expired, and `chatJti` matches. Returns `401` with `code: "session_expired"` when invalid/expired.

3. **Chat Session Endpoints (`mcp-server/src/chat/chatSessionRouter.ts`, `mcp-server/src/app.ts`)**
   - `POST /chat/session/start`: accepts the user's FinSight JWT, verifies it via `backend-v1` `GET /api/profile`, stores it encrypted in the MongoDB vault (5-minute TTL), and returns `{ chatToken, expiresIn: 300 }`.
   - `POST /chat/session/refresh`: protected by `requireChatAuth`; rotates `chatJti`, extends vault `expiresAt` by 5 minutes, and returns a new `chatToken` (invalidating the old one).
   - `POST /chat/session/end`: protected by `requireChatAuth`; deletes the `VaultSession` from MongoDB.

4. **Verification**
   - `npm run typecheck` (`tsc --noEmit`) passed with 0 errors.
   - `npm run build` (`tsc`) compiled cleanly to `mcp-server/dist/`.

---

## Files Added / Modified (Phase 3)

- **Modified:**
  - `mcp-server/src/vault/vaultModel.ts` (added `chatJti`)
  - `mcp-server/src/vault/vaultService.ts` (added `chatJti` support in `createVaultSession` and `touchVaultSession`)
  - `mcp-server/src/oauth/tokenUtils.ts` (added `signChatToken` and `verifyChatToken`)
  - `mcp-server/src/app.ts` (mounted `createChatSessionRouter()`)
  - `progress.md`
- **Added:**
  - `mcp-server/src/chat/chatAuthMiddleware.ts`
  - `mcp-server/src/chat/chatSessionRouter.ts`
- **Untouched:** `backend-v1/` and `frontend/` were not modified.

---

## What Was Built (Phase 4)

1. **Chat Message Endpoint (`mcp-server/src/chat/chatRouter.ts`, `mcp-server/src/app.ts`)**
   - `POST /chat/message`: requires a valid chat token (`requireChatAuth`), rate-limited to 10 messages/minute, validates input with Zod, runs the LLM tool-calling loop over the shared read-only tool registry, and returns `{ success: true, data: { message: { role: "assistant", content } } }`. Mounted in `app.ts`.

2. **Chat Service + Tool-Calling Loop (`mcp-server/src/chat/chatService.ts`)**
   - `processMessage` injects the FinSight system prompt (if missing), runs up to 5 tool calls per message, executes each tool from the shared registry via `executeTool` (decrypts the FinSight JWT from the vault per session), appends tool results as `tool` messages, and returns the final assistant reply (or a max-tool-calls message).

3. **Pluggable LLM Adapter Layer (`mcp-server/src/chat/llm/`)**
   - `types.ts`: common `Message`, `ToolCall`, `ChatCompletionResponse`, `StreamResponse`, and `LlmAdapter` interface (`chat` + `streamChat`); `Message` gained an optional `tool_calls` field.
   - `adapterFactory.ts`: selects the adapter by `env.llmProvider` — `openai`, `anthropic`, `gemini`; unknown providers throw.
   - `openaiAdapter.ts`, `anthropicAdapter.ts`, `geminiAdapter.ts`: provider implementations with tool calling; `openai`/`anthropic`/`gemini` all expose streaming (`streamChat`), with the endpoint returning the full reply when streaming is not used.
   - Fixed `max_tokens` (required by the Anthropic SDK) and OpenAI `tool_call` type narrowing so the code type-checks.

4. **Utils (`mcp-server/src/utils/asyncHandler.ts`)**
   - `asyncHandler` wrapper forwarding rejected promises to Express's error-handling middleware. The LLM adapter is resolved lazily so the module imports without LLM credentials configured.

5. **Verification**
   - `npm run typecheck` (`tsc --noEmit`) passed with 0 errors.
   - `npm run build` (`tsc`) compiled cleanly to `mcp-server/dist/`.
   - Compiled `createApp()` smoke-tested successfully.

---

### Files Added / Modified (Phase 4)

- **Modified:**
  - `mcp-server/src/app.ts` (mounted `createChatRouter()`)
  - `mcp-server/src/chat/chatRouter.ts` (reads `req.chatSessionId`, Zod input validation, `{ success, data }` response shape)
  - `mcp-server/src/chat/chatService.ts` (`zodToJsonSchema(z.object(t.inputSchema))`, assistant `tool_calls`, lazy adapter)
  - `mcp-server/src/chat/llm/types.ts` (added `tool_calls?: ToolCall[]` to `Message`)
  - `mcp-server/src/chat/llm/anthropicAdapter.ts` (added `max_tokens: 4096`)
  - `mcp-server/src/chat/llm/openaiAdapter.ts` (narrowed `tool_call` union)
- **Added:**
  - `mcp-server/src/utils/asyncHandler.ts`
- **Untouched:** `backend-v1/` and `frontend/` were not modified.

## What Was Built (Phase 5)

1. **MCP Chat API Client (`finsight-frontend/src/services/chatService.js`)**
   - Axios client for the MCP server chat endpoints (`POST /chat/session/start`, `/chat/session/refresh`, `/chat/session/end`, `/chat/message`).
   - Base URL from `VITE_MCP_BASE_URL` (following the existing `VITE_API_BASE_URL` convention), defaulting to `http://localhost:4000` in development.
   - Attaches the in-memory chat token as `Authorization: Bearer <chatToken>` to every request.

2. **Chat Session Hook (`finsight-frontend/src/hooks/useChat.js`)**
   - `start()` on sign in: calls `/chat/session/start` with the FinSight JWT read from storage; the returned chat token lives **only in React state, never in localStorage**.
   - Auto-refresh: calls `/chat/session/refresh` every ~4 minutes while logged in so the 5-minute chat token never silently dies.
   - `endSession()` on logout or `finsight:unauthorized` (token expiry): calls `/chat/session/end`, clears the token and messages, shows a friendly expiry message via sonner.
   - `sendMessage(content)`: posts to `/chat/message`, optimistically echoes the user message, renders the assistant reply; handles loading and error states.
   - Fails loudly when used outside `<AuthProvider>`.

3. **Floating Chat Widget (`finsight-frontend/src/components/chat/ChatWidget.jsx`)**
   - Floating action button (bottom-right) on every logged-in page, mounted inside `AppLayout`; hidden until a chat session is active.
   - Opens a themed chat panel (message bubbles, input field, send button, loading spinner) matching the existing Tailwind/CSS-variable styling and component conventions (`Button`, `Input`, `sonner` toasts).
   - Shows inline errors and a friendly message when the chat session ends/expires.

4. **Layout Integration (`finsight-frontend/src/components/layout/AppLayout.jsx`)**
   - Mounted `<ChatWidget />` so the widget appears on all authenticated pages (`/app/*`).

5. **Verification**
   - `npm run build` (`vite build`) in `finsight-frontend/` compiled cleanly to `dist/`.

---

### Files Added / Modified (Phase 5)

- **Modified:**
  - `finsight-frontend/src/components/layout/AppLayout.jsx` (mounted `ChatWidget`)
- **Added:**
  - `finsight-frontend/src/services/chatService.js`
  - `finsight-frontend/src/hooks/useChat.js`
  - `finsight-frontend/src/components/chat/ChatWidget.jsx`
- **Untouched:** `backend-v1/` was not modified.

## What Was Built (Phase 6)

1. **`mcp-server/.env.example`** — Complete template with all variables and comments:
   `PORT`, `MCP_PUBLIC_URL`, `NODE_ENV`, `FINSIGHT_API_URL`, `ALLOWED_ORIGINS`,
   `MONGODB_URI`, `VAULT_ENCRYPTION_KEY`, `TOKEN_SIGNING_SECRET`,
   `LLM_PROVIDER`, `LLM_MODEL`, `LLM_API_KEY`, `LLM_BASE_URL`. Includes secret
   generation commands (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).

2. **`finsight-frontend/.env.example`** — Frontend env template following the
   existing `VITE_` convention: `VITE_API_BASE_URL` and `VITE_MCP_BASE_URL`.

3. **`mcp-server/README.md`** — Full rewrite covering: architecture, endpoints,
   the 14 read-only tools, setup/build/run/typecheck, connecting external AI
   tools (ChatGPT/Claude/Cursor/Zed) via MCP OAuth 2.1 over Streamable HTTP,
   LLM provider configuration, Render deployment, security considerations,
   project structure, and local development checklist.

4. **`finsight-frontend/README.md`** — Added chat widget section, MCP server
   startup in "Run locally", `.env.local` copy step, and an environment
   variables table (`VITE_API_BASE_URL`, `VITE_MCP_BASE_URL`).

5. **Verification**
   - `npm run typecheck` (`tsc --noEmit`) in `mcp-server/` passed with 0 errors.
   - `npm run build` (`tsc`) in `mcp-server/` compiled cleanly to `dist/`.
   - `npm run build` (`vite build`) in `finsight-frontend/` compiled cleanly to
     `dist/`.
- **Untouched:** `backend-v1/` was not modified.

---

## Project Complete

All six phases are done:

1. Restructure into Express + shared tool registry + MongoDB vault ✅
2. OAuth for external AI tools + `/mcp` transport ✅
3. Chat session start/refresh/end ✅
4. Chat message endpoint + LLM adapters ✅
5. Frontend chat widget ✅
6. Env examples, README, final review ✅

