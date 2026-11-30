# FinSight Frontend

FinSight is a personal finance tracker for expenses, income, monthly budgets, savings goals, analytics, forecasts, and account settings.

## In-app chat widget

A floating FinSight Assistant widget appears on all logged-in pages (`/app/*`). It is powered by the MCP server's chat endpoints:

- On sign in, the frontend calls `POST /chat/session/start` with the user's FinSight JWT. The returned chat token lives **only in React memory, never in localStorage**.
- The chat token auto-refreshes every ~4 minutes while logged in.
- On logout or session expiry, the chat session is ended and the widget clears itself.
- Messages run through an LLM tool-calling loop that queries the user's own data via the shared read-only tool registry.

## Run locally

1. Start the API and the MCP server:

	```powershell
	Push-Location backend-v1
	npm install
	npm run dev
	Pop-Location

	The MCP server should be available at `http://localhost:4000`.

	Configure the backend environment and MongoDB connection before starting it. The API should be available at `http://localhost:5000/api`.

	```powershell
	Push-Location mcp-server
	npm install
	cp .env.example .env
	# Fill in .env (MONGODB_URI, VAULT_ENCRYPTION_KEY, TOKEN_SIGNING_SECRET, LLM_API_KEY, etc.)
	npm run dev
	Pop-Location
	```

	The MCP server should be available at `http://localhost:4000`.

2. In another terminal, start the frontend:

	```powershell
	Push-Location finsight-frontend
	npm install
	cp .env.example .env.local
	# Optionally set VITE_MCP_BASE_URL and VITE_API_BASE_URL
	npm run dev
	Pop-Location
	```

	Open the Vite URL printed in the terminal. Requests to `/api` are proxied to the local backend.

## Environment variables

Vite only exposes variables prefixed with `VITE_` to the browser.

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_BASE_URL` | `/api` (proxied) | Base URL of the FinSight backend-v1 API. |
| `VITE_MCP_BASE_URL` | `http://localhost:4000` | Base URL of the MCP + Chatbot server (chat widget). |

## Available commands

- `npm run dev` starts the Vite development server.
- `npm run build` creates the production bundle in `dist/`.
- `npm run preview` serves the production bundle locally.
- `npm run lint` runs Oxlint.

## App routes

- Public: `/`, `/login`, `/register`, `/forgot-password`, `/verify-otp`, `/reset-password`
- Protected: `/app/dashboard`, `/app/expenses`, `/app/income`, `/app/budgets`, `/app/goals`, `/app/analytics`, `/app/predictions`, `/app/ai-insights`, `/app/profile`

Password recovery uses the backend's 90-second email OTP flow. Financial data requires a valid bearer token from the API.
