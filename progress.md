# FinSight MCP + Chatbot — Progress

**Current Phase:** Phase 3 Complete (Chat session start/refresh/end)  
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

## Pending (Next Phases)

- **Phase 4:** `POST /chat/message` endpoint + pluggable LLM adapter layer (`openai`, `anthropic`, `gemini`) with tool-calling loop and streaming.
- **Phase 5:** Frontend floating chat widget + session lifecycle hooks on login/logout.
- **Phase 6:** Complete `.env.example` files (`mcp-server/` and `frontend/`), updated `README.md`, and final end-to-end review.
