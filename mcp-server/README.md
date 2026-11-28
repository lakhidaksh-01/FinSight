# FinSight MCP Server

A **Model Context Protocol (MCP)** server that exposes the FinSight backend as a set of read-only AI-assistant tools. Any MCP-compatible host (Claude Desktop, Cursor, Zed, your own agent, etc.) can call these tools to query a user's financial data without being able to modify it.

> **Scope:** Read-only. This server never calls a `POST`, `PUT`, or `DELETE` endpoint — it is safe to give to any AI assistant.

---

## Tools exposed

| Tool | Backend endpoint | What it returns |
|------|-----------------|-----------------|
| `get_profile` | `GET /api/profile` | User's name, email, currency, preferences |
| `list_expenses` | `GET /api/expenses` | Paginated expense list + summary stats |
| `get_expense` | `GET /api/expenses/:id` | Single expense by ObjectId |
| `list_income` | `GET /api/income` | Paginated income list + summary stats |
| `get_income` | `GET /api/income/:id` | Single income record |
| `list_budgets` | `GET /api/budgets` | Paginated budget list |
| `get_budget` | `GET /api/budgets/:id` | Single budget record |
| `list_goals` | `GET /api/goals` | Paginated savings goals |
| `get_goal` | `GET /api/goals/:id` | Single goal |
| `get_analytics_dashboard` | `GET /api/analytics/dashboard` | totalIncome, totalExpenses, savings, savingsRate |
| `get_analytics_spending` | `GET /api/analytics/spending` | Expenses by category |
| `get_analytics_savings` | `GET /api/analytics/savings` | Savings summary |
| `list_predictions` | `GET /api/predictions` | Stored ML forecast records |
| `get_latest_prediction` | `GET /api/predictions/latest` | Most recent ML spending forecast |

---

## Prerequisites

- **Node.js ≥ 18** (uses native `fetch`)
- A running **FinSight `backend-v1`** instance
- A valid **JWT** for the user whose data you want to expose (obtain via `POST /api/auth/login`)

---

## Setup

### 1. Install dependencies

```bash
cd mcp-server
npm install
```

### 2. Build

```bash
npm run build
# Output: dist/index.js
```

### 3. Configure environment

Copy the example env file and fill in your values:

```bash
cp .env.example .env
```

Edit `.env`:

```env
# URL of your running FinSight backend-v1 instance
FINSIGHT_API_URL=http://localhost:5000

# JWT obtained from POST /api/auth/login
FINSIGHT_JWT=eyJhbGci...
```

> **Security note:** The JWT grants full read access to that user's financial data.  
> Keep `.env` out of version control (it is already in `.gitignore`).

### 4. Run (standalone test)

```bash
FINSIGHT_API_URL=http://localhost:5000 FINSIGHT_JWT=<token> node dist/index.js
```

The server communicates over **stdio**, so it won't print anything to stdout on startup — it's waiting for MCP messages. Startup confirmation goes to stderr.

---

## Connecting to an MCP host

### Claude Desktop

Add to `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) or  
`%APPDATA%\Claude\claude_desktop_config.json` (Windows):

```json
{
  "mcpServers": {
    "finsight": {
      "command": "node",
      "args": ["C:/path/to/FinSight/mcp-server/dist/index.js"],
      "env": {
        "FINSIGHT_API_URL": "http://localhost:5000",
        "FINSIGHT_JWT": "eyJhbGci..."
      }
    }
  }
}
```

Restart Claude Desktop. The FinSight tools will appear in the tool picker.

### Cursor / Zed / other MCP-compatible hosts

Use the same `command` + `args` + `env` pattern — consult each host's MCP configuration docs.

### Antigravity (this IDE)

Add to your Antigravity MCP config (`~/.gemini/antigravity/mcp.json` or via the Plugins Manager):

```json
{
  "mcpServers": {
    "finsight": {
      "command": "node",
      "args": ["C:/path/to/FinSight/mcp-server/dist/index.js"],
      "env": {
        "FINSIGHT_API_URL": "http://localhost:5000",
        "FINSIGHT_JWT": "eyJhbGci..."
      }
    }
  }
}
```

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
│   └── index.ts          # All tool definitions + server bootstrap
├── dist/                 # Compiled JS (git-ignored)
├── .env.example          # Template — copy to .env and fill in values
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

---

## How it works

```
MCP Host  ──stdio──▶  mcp-server/dist/index.js
                              │
                       fetch() + Bearer JWT
                              │
                              ▼
                    backend-v1  (Express / MongoDB)
```

1. The MCP host (Claude, Cursor, etc.) spawns `node dist/index.js` as a subprocess.
2. The two processes exchange JSON-RPC messages over **stdin / stdout**.
3. When a tool is invoked, the server makes an HTTP `GET` to `backend-v1`, forwarding the JWT as a `Bearer` token.
4. The JSON response is returned to the host as text content.
5. Errors from the backend surface as `isError: true` text content — the host can read and explain them.

---

## Security considerations

| Concern | Mitigation |
|---------|-----------|
| JWT exposure | Stored only in env vars; never logged to stdout |
| Write access | Only `GET` requests are issued — no mutation endpoints are exposed |
| CORS | Not applicable — server-to-server HTTP call |
| Token scope | One JWT = one user's data; rotate regularly |
| Rate limiting | Backend enforces 20 req / 15 min on auth; other endpoints are unthrottled |
