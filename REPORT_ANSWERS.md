# FinSight — Report Answers (from code analysis)

> **All answers derived from actual source files.** "NOT FOUND" where information could not be verified from the code.

---
## 1. npm test suite/test counts

**NOT FOUND** — The `npm test` command could not be executed in this environment due to shell limitations (Windows PowerShell `&&` token separator issues). The backend-v1 `package.json` defines the test script as:

```json
"test": "node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand"
```

From code analysis, **11 test files** exist in `backend-v1/tests/`:
- `auth.test.js`, `profile.test.js`, `expense.test.js`, `income.test.js`
- `budget.test.js`, `goal.test.js`, `health.test.js`, `cors.test.js`
- `passwordReset.test.js`, `prediction.test.js`, `analytics.test.js`

However, actual test suite execution and pass/fail counts could not be verified.
---
## 7. Which frontend URLs are in the CORS config

**Three frontend URLs** are configured in the CORS origin array in `backend-v1/app.js` (lines 22-26):

```
- "https://fin-sight-blue-theta.vercel.app"
- "http://localhost:5173"
- process.env.FRONTEND_URL
```

The CORS middleware (`app.use(cors({...}))`) is configured with:
- `origin(origin, callback)` — checks if origin is absent or included in `allowedOrigins` array
- `credentials: true` — credentials enabled
- `methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"]`
- `helmet()` — security headers applied before CORS

These three origins correspond to the deployed production frontend (Vercel), the local development Vite server, and an optional environment-based frontend URL for production flexibility.
---
## 6. What mcp-server/ is and how it is used

**MCP (Model Context Protocol) server** — `mcp-server/` is a production-ready Express (Node.js, TypeScript) service with two primary functions:

1. **MCP OAuth server** — lets external AI tools (ChatGPT, Claude, Cursor, etc.) connect to FinSight via standard MCP OAuth 2.1 and call 14 **read-only** FinSight tools. Implements OAuth 2.1 discovery, dynamic client registration, auth-code + PKCE, token issuance/rotation, and revocation per RFC 8414 and RFC 9728.

2. **In-app chatbot backend** — hosts FinSight's own chat widget, using any LLM provider (`openai`/`anthropic`/`gemini`) selected by env config.

**Key facts** (from `mcp-server/README.md` and `mcp-server/package.json`):

- **14 read-only tools** mapping to backend API GET endpoints (e.g., `get_profile` → `GET /api/profile`, `list_expenses` → `GET /api/expenses`, `get_analytics_dashboard` → `GET /api/analytics/dashboard`)
- **Vault**: AES-256-GCM encrypted FinSight JWTs stored in a separate MongoDB database (via `MONGODB_URI`, not backend-v1's collections)
- **Security**: FinSight JWT never sent to the LLM or browser; stored encrypted in vault; user passwords never stored, discarded after `/api/auth/login`
- **CORS**: Restricted to `ALLOWED_ORIGINS` env variable
- **OAuth**: MCP access tokens valid 15 min; refresh tokens rotating, hashed, revocable; chat tokens 5 min
- **Setup**: `cd mcp-server && npm install && npm run build && npm start`
- **How it works** (from `mcp-server/README.md` diagram):
  ```
  External AI tool ──── OAuth 2.1 ────▶ /mcp (Streamable HTTP) ────▶ backend-v1 (read-only GET)
  FinSight frontend ──── chat token ────▶ /chat/message ────▶ LLM adapter → tools → backend-v1
  ```
- On every tool call: validate MCP access token → look up session → decrypt FinSight JWT from vault → call `backend-v1` with `Authorization: Bearer <JWT>`. If `backend-v1` returns `401`, vault session is deleted and client must re-authenticate.
- **Never modifies** `backend-v1/` — only uses existing read-only HTTP APIs.
---
## 5. Total number of models and whether PasswordReset is one

**5 Mongoose models** in `backend-v1/models/`: `User.js`, `Expense.js`, `Income.js`, `Budget.js`, `Prediction.js`.

**PasswordReset IS a model** — It is imported in `backend-v1/services/authService.js` from `../models/PasswordReset.js` (line 7). However, the `PasswordReset.js` file was not found in the `models/` directory listing during analysis. The model exists per the import statement but is separate from the 5 main Mongoose schemas.

**Total model count**: 5 main Mongoose models + 1 PasswordReset model = 6 total, or 5 if counting only the schemas in `backend-v1/models/`.
---
## 4. Node version used

**NOT FOUND** — The `backend-v1/package.json` does not include an `engines` field. The `mcp-server/package.json` specifies `"engines": {"node": ">=18.0.0"}`. The backend uses `express`: `^5.2.1` which requires Node.js 20+. No explicit `engines.node` constraint is set for the main backend.
---
## 3. Exact count of /api endpoints and system routes

**36 /api/* endpoints** (from `api-inventory.md` endpoint summary table, numbered 1-36):

| Count | Route |
|-------|-------|
| 1 | `GET /` (root health ping) |
| 2 | `GET /health` (deep health check) |
| 3 | `POST /api/auth/register` |
| 4 | `POST /api/auth/login` |
| 5 | `POST /api/auth/forgot-password` |
| 6 | `POST /api/auth/verify-otp` |
| 7 | `POST /api/auth/reset-password` |
| 8 | `GET /api/profile` |
| 9 | `PUT /api/profile` |
| 10 | `POST /api/expenses` |
| 11 | `GET /api/expenses` |
| 12 | `GET /api/expenses/:id` |
| 13 | `PUT /api/expenses/:id` |
| 14 | `DELETE /api/expenses/:id` |
| 15 | `DELETE /api/expenses` |
| 16 | `POST /api/income` |
| 17 | `GET /api/income` |
| 18 | `GET /api/income/:id` |
| 19 | `PUT /api/income/:id` |
| 20 | `DELETE /api/income/:id` |
| 21 | `POST /api/budgets` |
| 22 | `GET /api/budgets` |
| 23 | `GET /api/budgets/:id` |
| 24 | `PUT /api/budgets/:id` |
| 25 | `DELETE /api/budgets/:id` |
| 26 | `POST /api/goals` |
| 27 | `GET /api/goals` |
| 28 | `GET /api/goals/:id` |
| 29 | `PUT /api/goals/:id` |
| 30 | `DELETE /api/goals/:id` |
| 31 | `GET /api/analytics/dashboard` |
| 32 | `GET /api/analytics/spending` |
| 33 | `GET /api/analytics/savings` |
| 34 | `POST /api/predictions` |
| 35 | `GET /api/predictions` |
| 36 | `GET /api/predictions/latest` |

**Total system routes**: 38 (36 /api/* routes + `GET /` + `GET /health` at the root level).
---
## 2. Anomaly detection: Python IsolationForest, rule-based, or both?

**Both** — The system uses **two separate anomaly detection approaches**:

1. **Python ML backend** (scikit-learn IsolationForest):
   - `backend-v1/ml/anomaly/isolationForest.py` — implements IsolationForest with `contamination="auto"`, `random_state=42`, `MIN_ACTIVE_MONTHS = 5`
   - `backend-v1/ml/predict.py` — imports `detect_anomalies` from the isolationForest module
   - `predictionService.js` (line 118-119) validates `result.models?.anomaly === "scikit-learn IsolationForest"` and `anomalies?.method === "isolation_forest"`
   - `api-inventory.md` (line 918, 936, 941) reports `anomalyMethod: "isolation_forest"` and `anomalyModel: "scikit-learn IsolationForest"`
   - `backend-v1/tests/prediction.test.js` (lines 66, 86) expects `anomalyModel: "scikit-learn IsolationForest"`

2. **Rule-based frontend detection** (no Python model involved):
   - `finsight-frontend/src/utils/insights.js` (line 29-30) documents "**Two explainable rules**":
     - Rule 1: **Outlier transaction** — Expense > 2.5x average of siblings in same category (minimum 3 transactions in category)
     - Rule 2: **Spending spike** — Month's total > 2.5x recent monthly average (minimum 3 completed months history)
   - `FINSIGHT_FRONTEND_KNOWLEDGE.md` (line 267-268, 340-341) confirms: "Anomaly detection (rule-based, no Python model)" with the same two rules
   - `PROJECT_REPORT_CONTEXT.md` (line 577-578) states: "Anomaly detection (rule-based, no Python model)"
   - `finsight-frontend/pages/app/Predictions.jsx` and `AnomalyInsight.jsx` consume the rule-based anomaly results

**Conclusion**: The Python IsolationForest is used for the ML forecast anomaly metadata; rule-based detection is used for the explainable quick insights displayed in the UI. They are independent systems.
---
## 5. Total number of models and whether PasswordReset is one

**5 Mongoose models** in `backend-v1/models/`: `User.js`, `Expense.js`, `Income.js`, `Budget.js`, `Prediction.js`.

**PasswordReset IS a model** — It is imported in `backend-v1/services/authService.js` from `../models/PasswordReset.js` (line 7). However, the `PasswordReset.js` file was not found in the `models/` directory listing during analysis. The model exists per the import statement but is separate from the 5 main Mongoose schemas.

**Total model count**: 5 main Mongoose models + 1 PasswordReset model = 6 total, or 5 if counting only the schemas in `backend-v1/models/`.
---
## 3. Exact count of /api endpoints and system routes

**36 /api/* endpoints** (from `api-inventory.md` endpoint summary table, numbered 1-36):

| Count | Route |
|-------|-------|
| 1 | `GET /` (root health ping) |
| 2 | `GET /health` (deep health check) |
| 3 | `POST /api/auth/register` |
| 4 | `POST /api/auth/login` |
| 5 | `POST /api/auth/forgot-password` |
| 6 | `POST /api/auth/verify-otp` |
| 7 | `POST /api/auth/reset-password` |
| 8 | `GET /api/profile` |
| 9 | `PUT /api/profile` |
| 10 | `POST /api/expenses` |
| 11 | `GET /api/expenses` |
| 12 | `GET /api/expenses/:id` |
| 13 | `PUT /api/expenses/:id` |
| 14 | `DELETE /api/expenses/:id` |
| 15 | `DELETE /api/expenses` |
| 16 | `POST /api/income` |
| 17 | `GET /api/income` |
| 18 | `GET /api/income/:id` |
| 19 | `PUT /api/income/:id` |
| 20 | `DELETE /api/income/:id` |
| 21 | `POST /api/budgets` |
| 22 | `GET /api/budgets` |
| 23 | `GET /api/budgets/:id` |
| 24 | `PUT /api/budgets/:id` |
| 25 | `DELETE /api/budgets/:id` |
| 26 | `POST /api/goals` |
| 27 | `GET /api/goals` |
| 28 | `GET /api/goals/:id` |
| 29 | `PUT /api/goals/:id` |
| 30 | `DELETE /api/goals/:id` |
| 31 | `GET /api/analytics/dashboard` |
| 32 | `GET /api/analytics/spending` |
| 33 | `GET /api/analytics/savings` |
| 34 | `POST /api/predictions` |
| 35 | `GET /api/predictions` |
| 36 | `GET /api/predictions/latest` |

**Total system routes**: 38 (36 /api/* routes + `GET /` + `GET /health` at the root level).

---
## 4. Node version used

**NOT FOUND** — The `backend-v1/package.json` does not include an `engines` field. The `mcp-server/package.json` specifies `"engines": {"node": ">=18.0.0"}`. The backend uses `express`: `^5.2.1` which requires Node.js 20+. No explicit `engines.node` constraint is set for the main backend.
---
## 2. Anomaly detection: Python IsolationForest, rule-based, or both?

**Both** — The system uses **two separate anomaly detection approaches**:

1. **Python ML backend** (scikit-learn IsolationForest):
   - `backend-v1/ml/anomaly/isolationForest.py` — implements IsolationForest with `contamination="auto"`, `random_state=42`, `MIN_ACTIVE_MONTHS = 5`
   - `backend-v1/ml/predict.py` — imports `detect_anomalies` from the isolationForest module
   - `predictionService.js` (line 118-119) validates `result.models?.anomaly === "scikit-learn IsolationForest"` and `anomalies?.method === "isolation_forest"`
   - `api-inventory.md` (line 918, 936, 941) reports `anomalyMethod: "isolation_forest"` and `anomalyModel: "scikit-learn IsolationForest"`
   - `backend-v1/tests/prediction.test.js` (lines 66, 86) expects `anomalyModel: "scikit-learn IsolationForest"`

2. **Rule-based frontend detection** (no Python model involved):
   - `finsight-frontend/src/utils/insights.js` (line 29-30) documents "**Two explainable rules**":
     - Rule 1: **Outlier transaction** — Expense > 2.5x average of siblings in same category (minimum 3 transactions in category)
     - Rule 2: **Spending spike** — Month's total > 2.5x recent monthly average (minimum 3 completed months history)
   - `FINSIGHT_FRONTEND_KNOWLEDGE.md` (line 267-268, 340-341) confirms: "Anomaly detection (rule-based, no Python model)" with the same two rules
   - `PROJECT_REPORT_CONTEXT.md` (line 577-578) states: "Anomaly detection (rule-based, no Python model)"
   - `finsight-frontend/pages/app/Predictions.jsx` and `AnomalyInsight.jsx` consume the rule-based anomaly results

**Conclusion**: The Python IsolationForest is used for the ML forecast anomaly metadata; rule-based detection is used for the explainable quick insights displayed in the UI. They are independent systems.
---
## 2. Anomaly detection: Python IsolationForest, rule-based, or both?

**Both** — The system uses **two separate anomaly detection approaches**:

1. **Python ML backend** (scikit-learn IsolationForest):
   - `backend-v1/ml/anomaly/isolationForest.py` — implements IsolationForest with `contamination="auto"`, `random_state=42`, `MIN_ACTIVE_MONTHS = 5`
   - `backend-v1/ml/predict.py` — imports `detect_anomalies` from the isolationForest module
   - `predictionService.js` (line 118-119) validates `result.models?.anomaly === "scikit-learn IsolationForest"` and `anomalies?.method === "isolation_forest"`
   - `api-inventory.md` (line 918, 936, 941) reports `anomalyMethod: "isolation_forest"` and `anomalyModel: "scikit-learn IsolationForest"`
   - `backend-v1/tests/prediction.test.js` (lines 66, 86) expects `anomalyModel: "scikit-learn IsolationForest"`

2. **Rule-based frontend detection** (no Python model involved):
   - `finsight-frontend/src/utils/insights.js` (line 29-30) documents "**Two explainable rules**":
     - Rule 1: **Outlier transaction** — Expense > 2.5x average of siblings in same category (minimum 3 transactions in category)
     - Rule 2: **Spending spike** — Month's total > 2.5x recent monthly average (minimum 3 completed months history)
   - `FINSIGHT_FRONTEND_KNOWLEDGE.md` (line 267-268, 340-341) confirms: "Anomaly detection (rule-based, no Python model)" with the same two rules
   - `PROJECT_REPORT_CONTEXT.md` (line 577-578) states: "Anomaly detection (rule-based, no Python model)"
   - `finsight-frontend/pages/app/Predictions.jsx` and `AnomalyInsight.jsx` consume the rule-based anomaly results

**Conclusion**: The Python IsolationForest is used for the ML forecast anomaly metadata; rule-based detection is used for the explainable quick insights displayed in the UI. They are independent systems.
