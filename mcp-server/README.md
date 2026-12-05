# FinSight MCP + Chatbot Server

A production-ready **Express (Node.js, TypeScript)** service that does two things:

1. **MCP OAuth server** — lets external AI tools (ChatGPT, Claude, Cursor, etc.) connect to FinSight via standard MCP OAuth 2.1 and call the 14 read-only FinSight tools.
2. **In-app chatbot backend** — hosts FinSight's own chat widget, using any LLM provider (`openai` / `anthropic` / `gemini`) selected by env config.

When finished, you only need to fill in `.env` values and run it. It is deployable on **Render**.

> **Hard rules:** `backend-v1/` is never modified — only its existing read-only HTTP APIs are used. The FinSight JWT is never sent to external AI tools, the LLM, or the browser by the MCP server.

---

## Architecture

```
External AI tool  ── OAuth 2.1 ──▶  /mcp (Streamable HTTP)  ──▶  backend-v1 (read-only GET)
FinSight frontend ── chat token ──▶ /chat/*                ──▶  LLM adapter → tools → backend-v1
```

Parts of the single Express app (`mcp-server/src/app.ts`):

| Part | Responsibility |
|------|----------------|
| **Tool registry** | The 14 read-only FinSight tools, defined once with Zod schemas; shared by the MCP transport and the chatbot |
| **Vault** | AES-256-GCM encrypted FinSight JWTs in MongoDB (separate DB via `MONGODB_URI`, not backend-v1's collections) |
| **OAuth server** | Discovery, dynamic client registration, auth-code + PKCE, token issuance/rotation, revocation |
| **Streamable HTTP `/mcp`** | MCP transport requiring a valid MCP access token |
| **Chat session service** | `/chat/session/start | refresh | end` for FinSight's own chatbot |
| **Chat service** | `POST /chat/message` with a pluggable LLM adapter layer and tool-calling loop (max 5 calls/message) |

Every tool call: validate token → look up session → decrypt FinSight JWT from vault → call `backend-v1` with `Authorization: Bearer <JWT>`. If `backend-v1` returns `401`, the vault session is deleted and the client must re-authenticate.

---

## Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `GET /` | GET | Service status ping |
| `GET /health` | GET | Render health check (200 when MongoDB connected) |
| `/.well-known/oauth-authorization-server` | GET | OAuth 2.1 discovery (RFC 8414) |
| `/.well-known/oauth-protected-resource` | GET | OAuth protected resource metadata (RFC 9728) |
| `/register` | POST | Dynamic client registration (RFC 7591) |
| `/authorize` | GET/POST | Authorization-code login with PKCE (S256) |
| `/token` | POST | Issues MCP access token (15 min) + rotating refresh token |
| `/revoke` | POST | Revocation (RFC 7009) |
| `/mcp` | GET/POST/DELETE | Streamable HTTP MCP transport (stateless) |
| `/chat/session/start` | POST | Start a chat session with the FinSight JWT |
| `/chat/session/refresh` | POST | Rotate/extend the chat token (~every 4 min) |
| `/chat/session/end` | POST | End a chat session (on logout) |
| `/chat/message` | POST | Send a message to the FinSight chatbot |

---

## Knowledge base ingestion

Run `npm run reindex` from `mcp-server/` to read the repository-root
`FINSIGHT_FRONTEND_KNOWLEDGE.md`, split it into Markdown-section chunks, generate
embeddings through a configured OpenAI-compatible API, and store chunk text,
section metadata, model ID, and vectors in MongoDB Atlas's `knowledge_chunks`
collection. The script creates or updates the Atlas Vector Search index using
the returned vector dimension.

Set `EMBEDDING_API_URL` to the provider's `/v1/embeddings` endpoint,
`EMBEDDING_API_KEY`, and `EMBEDDING_MODEL`. `EMBEDDING_DIMENSIONS` is optional;
when unset, the API's default vector size is used. Models requiring different
document/query task types can use `EMBEDDING_DOCUMENT_INPUT_TYPE` and
`EMBEDDING_QUERY_INPUT_TYPE`. The exported `searchKnowledge()` helper embeds
queries with these same settings and searches the Atlas index, ensuring
ingestion and retrieval use one configured model and dimension. The chatbot
retrieves up to five chunks for frontend/product questions; personalized
financial questions bypass static retrieval and use the authenticated FinSight
tools within the existing chat session.

The client follows NVIDIA's OpenAI-compatible NeMo Retriever Embedding NIM
`POST /v1/embeddings` contract. NVIDIA's docs recommend `passage` for documents
and `query` for search queries on models requiring asymmetric task types.
Configure the desired NVIDIA NIM URL, model, key, dimensions, and task types
through the variables above; the implementation does not select a provider or
model by default.

References: [NVIDIA NeMo Retriever Embedding NIM API usage](https://docs.nvidia.com/nim/nemo-retriever/embedding/latest/use-the-api-openai.html) and [supported models](https://docs.nvidia.com/nim/nemo-retriever/embedding/latest/support-matrix.html).

## The 14 read-only tools

| Tool | Backend endpoint |
|------|------------------|
| `get_profile` | `GET /api/profile` |
| `list_expenses` / `get_expense` | `GET /api/expenses` |
| `list_income` / `get_income` | `GET /api/income` |
| `list_budgets` / `get_budget` | `GET /api/budgets` |
| `list_goals` / `get_goal` | `GET /api/goals` |
| `get_analytics_dashboard` | `GET /api/analytics/dashboard` |
| `get_analytics_spending` | `GET /api/analytics/spending` |
| `get_analytics_savings` | `GET /api/analytics/savings` |
| `list_predictions` / `get_latest_prediction` | `GET /api/predictions` |

Only `GET` requests are issued — no `POST`/`PUT`/`DELETE` endpoints are exposed as tools.

## Setup

### 1. Install dependencies

```bash
cd mcp-server
npm install
```

### 2. Configure environment

Copy the example env file and fill in your values:

```bash
cp .env.example .env
```

Edit `.env`. Every value is documented in `.env.example`. The ones you **must** set before first run:

| Variable | What to put |
|----------|-------------|
| `MONGODB_URI` | MongoDB connection string for the vault (a separate DB from backend-v1) |
| `VAULT_ENCRYPTION_KEY` | 32-byte key (64 hex chars or base64) for AES-256-GCM |
| `TOKEN_SIGNING_SECRET` | Random secret for signing MCP/chat JWTs |
| `LLM_API_KEY` | API key for your chosen LLM provider |
| `MCP_PUBLIC_URL` | Public URL of this server (OAuth issuer) |
| `ALLOWED_ORIGINS` | Comma-separated list including your frontend URL |

Generate secrets with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Build

```bash
npm run build
# Output: mcp-server/dist/
```

### 4. Run

```bash
npm start
# Port comes from PORT env (default 4000)
```

### 5. Type-check

```bash
npm run typecheck
```

---

## Connecting an external AI tool (MCP connector)

The server implements MCP-spec OAuth 2.1 over Streamable HTTP at `POST /mcp`.

### Discovery
Clients fetch `/.well-known/oauth-authorization-server` and `/.well-known/oauth-protected-resource` from your `MCP_PUBLIC_URL`.

### ChatGPT / Claude connector
Add a new MCP connector pointing at:

```
https://<your-MCP_PUBLIC_URL>/mcp
```

The connector initiates the OAuth code flow with PKCE. On `/authorize` the user signs in with their FinSight email + password; the server verifies against `backend-v1`, stores the FinSight JWT encrypted in the vault, and issues an MCP access token. The FinSight JWT never leaves the server.

### Cursor / Zed / other MCP-compatible hosts
Use the same `https://<MCP_PUBLIC_URL>/mcp` Streamable HTTP endpoint with the host's OAuth flow.

---

## LLM provider configuration

Set `LLM_PROVIDER` to one of `openai`, `anthropic`, or `gemini` in `.env`:

- **openai** — `LLM_MODEL=gpt-4o`, `LLM_API_KEY=<key>`, optional `LLM_BASE_URL` for any OpenAI-compatible endpoint
- **anthropic** — `LLM_MODEL=claude-3-sonnet-...`, `LLM_API_KEY=<key>`
- **gemini** — `LLM_MODEL=gemini-1.5-pro`, `LLM_API_KEY=<key>`

Adding a new provider requires only one new adapter file under `src/chat/llm/` implementing the `LlmAdapter` interface.

---

## Deploy on Render

1. Create a new **Web Service** on Render, connect this repo, and set the root directory to `mcp-server/`.
2. Build command: `npm install && npm run build`
3. Start command: `npm start`
4. Add all environment variables from `.env.example` in the Render dashboard.
5. Render provides `PORT` automatically; the app reads it from env.
6. Set `MCP_PUBLIC_URL` to your Render service URL (e.g. `https://finsight-mcp.onrender.com`).
7. Set `ALLOWED_ORIGINS` to your deployed frontend URL.

The `GET /health` endpoint is used by Render for health checks.

---

## Development

Watch mode (recompiles on save):

```bash
npm run dev
```

Type-check only (no emit):

```bash
npm run typecheck
```

---

## Project structure

```
mcp-server/
├── src/
│   ├── app.ts              # Express app: middleware + all routers
│   ├── index.ts            # Entry point: MongoDB connect, listen, graceful shutdown
│   ├── config/env.ts       # Env parsing (validated, typed)
│   ├── backend/finsightClient.ts   # HTTP client to backend-v1 + 401 session cleanup
│   ├── db/mongo.ts         # MongoDB connection
│   ├── vault/              # AES-256-GCM encryption + VaultSession model + service
│   ├── tools/registry.ts   # 14 read-only tools + executeTool
│   ├── oauth/              # Discovery, registration, authorize, token, revoke
│   ├── mcp/                # Streamable HTTP /mcp transport + auth middleware
│   ├── chat/               # Chat session endpoints + auth middleware + message router
│   │   └── llm/            # Pluggable adapter layer (openai, anthropic, gemini)
│   └── utils/asyncHandler.ts
├── .env.example            # Template — copy to .env and fill in values
├── .gitignore
├── package.json            # build / start / dev / typecheck scripts
├── tsconfig.json
└── README.md
```

---

## How it works

```
External AI tool  ── OAuth 2.1 ──▶  /mcp (Streamable HTTP)
FinSight frontend ── chat token ──▶ /chat/message
                              │
                        decrypt FinSight JWT from vault
                              │
                              ▼
                    backend-v1  (GET /api/...)
                              │
                        read-only financial data
```

1. The external AI tool initiates OAuth 2.1 against `/.well-known/oauth-authorization-server`.
2. The user signs in on `/authorize`; the server verifies the FinSight JWT against `backend-v1` `GET /api/profile`.
3. The JWT is stored encrypted (AES-256-GCM) in the MongoDB vault, linked to an MCP access token.
4. On every tool call, the server validates the MCP access token, decrypts the vault JWT, and calls `backend-v1` with `Authorization: Bearer <JWT>`.
5. For FinSight's own chat widget, the frontend starts a chat session with its JWT, then sends messages to `/chat/message`, which runs the LLM tool-calling loop over the shared read-only tool registry.

---

## Security considerations

| Concern | Mitigation |
|---------|-----------|
| FinSight JWT | Stored encrypted (AES-256-GCM) in MongoDB vault; never logged, never sent to the LLM or browser |
| User passwords | Never stored; discarded immediately after `/api/auth/login` |
| CORS | Restricted to `ALLOWED_ORIGINS` |
| Tokens | MCP access tokens 15 min; refresh tokens rotating, hashed, revocable; chat tokens 5 min |
| Vault cleanup | MongoDB TTL index on `expiresAt`; expired/invalid sessions deleted on 401 |
| Write access | Only `GET` endpoints exposed as tools — no mutation |
