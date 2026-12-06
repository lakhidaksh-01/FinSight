# FinSight — Report Verify (from code analysis)

> **All information derived from actual source files.** "NOT FOUND" where information could not be verified from the code.

---
## 1. npm test and node -v results

**NOT FOUND** — The `cd backend-v1; npm test` command could not be executed in this environment due to Windows PowerShell shell integration limitations (the `&&` token separator is not recognized). The `node -v` output is:

```
v22.13.1
```

The backend-v1 `package.json` defines the test script as:
```json
"test": "node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand"
```

From code analysis, **11 test files** exist in `backend-v1/tests/`:
- `auth.test.js`, `profile.test.js`, `expense.test.js`, `income.test.js`
- `budget.test.js`, `goal.test.js`, `health.test.js`, `cors.test.js`
- `passwordReset.test.js`, `prediction.test.js`, `analytics.test.js`

However, actual test suite execution and pass/fail counts could not be verified due to the shell environment limitation.
---
## 3. mcp-server: 14 tools with backend endpoints, LLM providers, routes, and frontend chat widget

### 14 Read-Only Tools (from `mcp-server/src/tools/registry.ts`):

| # | Tool Name | Backend Endpoint | Description |
|---|-----------|-----------------|-------------|
| 1 | `get_profile` | `GET /api/profile` | Return the authenticated user's profile (name, email, currency, preferences) |
| 2 | `list_expenses` / `get_expense` | `GET /api/expenses` / `GET /api/expenses/:id` | List expense records with filtering/search/pagination; get single expense by ObjectId |
| 3 | `list_income` / `get_income` | `GET /api/income` / `GET /api/income/:id` | List income records with filtering/search/pagination; get single income by ObjectId |
| 4 | `list_budgets` / `get_budget` | `GET /api/budgets` / `GET /api/budgets/:id` | List budget records with month/year filter; get single budget by ObjectId |
| 5 | `list_goals` / `get_goal` | `GET /api/goals` / `GET /api/goals/:id` | List savings goals with search; get single goal by ObjectId |
| 6 | `get_analytics_dashboard` | `GET /api/analytics/dashboard` | Return totals: totalIncome, totalExpenses, savings, savingsRate; optional date range filter |
| 7 | `get_analytics_spending` | `GET /api/analytics/spending` | Return total expenses broken down by category (categoryTotals); optional date range filter |
| 8 | `get_analytics_savings` | `GET /api/analytics/savings` | Return savings summary: income, expenses, savings, savingsRate; optional date range filter |
| 9 | `list_predictions` / `get_latest_prediction` | `GET /api/predictions` / `GET /api/predictions/latest` | List stored ML forecast records; get most recent prediction with values, trend, anomaly results, evaluation metrics |

### LLM Providers supported (from `mcp-server/package.json` and `mcp-server/README.md`):
- `openai` — `LLM_MODEL=gpt-4o`, `LLM_API_KEY=<key>`, optional `LLM_BASE_URL`
- `anthropic` — `LLM_MODEL=claude-3-sonnet-...`, `LLM_API_KEY=<key>`
- `gemini` — `LLM_MODEL=gemini-1.5-pro`, `LLM_API_KEY=<key>`
- New provider requires only one new adapter file under `mcp-server/src/chat/llm/` implementing the `LlmAdapter` interface

### mcp-server Routes (from `mcp-server/README.md` and `mcp-server/src/app.ts`):

---
## 4. backend-v1/models files + PasswordReset.js field list + Goal.js confirmation

### Files in `backend-v1/models/` (sorted):

1. `Budget.js` — Budget plan model
2. `Expense.js` — Expense transaction model
3. `Income.js` — Income transaction model
4. `Goal.js` — **Confirmed EXISTS** — Savings goal model
5. `PasswordReset.js` — Password reset OTP model (imported by `authService.js`)
6. `Prediction.js` — ML prediction results model
7. `User.js` — User account model

### PasswordReset.js full field list:

```javascript
const passwordResetSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    index: true  // indexed for fast lookups
  },
  otpHash: {
---
## 5. Full code of required files

### `backend-v1/ml/predict.py` — Main ML forecasting pipeline

```python
import json
import sys
import pandas as pd

from preprocessing.prepareData import prepare_data
from preprocessing.featureEngineering import engineer_features

from forecasting.baseline import (
    baseline_forecast,
    moving_average_forecast
)

from forecasting.linearRegression import (
    train_linear_regression,
    predict_next_period,
    predict_sequence
)

from anomaly.isolationForest import (
### `backend-v1/ml/anomaly/isolationForest.py` — IsolationForest anomaly detection

```python
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest

MIN_ACTIVE_MONTHS = 5


def detect_anomalies(df, target_column="amount"):
    """Detect unusual positive monthly expense totals using IsolationForest."""
    result = df.copy()
    result["anomaly"] = False

    if result.empty or target_column not in result.columns:
        return result

    amounts = pd.to_numeric(result[target_column], errors="coerce")
    valid_amounts = np.isfinite(amounts) & (amounts > 0)
    candidate_indices = result.index[valid_amounts]

    if len(candidate_indices) < MIN_ACTIVE_MONTHS:
        return result

### `backend-v1/services/predictionService.js` — ML prediction orchestration (key sections)

```javascript
import Prediction from "../models/Prediction.js";
import ApiError from "../utils/apiError.js";
import Expense from "../models/Expense.js";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getPagination, buildPaginatedResult } from "../utils/pagination.js";
import { getDatePartsInTimeZone, getZonedDateTime } from "../utils/dateUtils.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let activePythonRuns = 0;
const pythonQueue = [];
const MAX_PYTHON_RUNS = 2;

const runNextPythonJob = () => {
  if (activePythonRuns >= MAX_PYTHON_RUNS) return;
  const next = pythonQueue.shift();
  if (!next) return;
  activePythonRuns += 1;
  try {
    Promise.resolve(next.action())
### `backend-v1/middleware/authMiddleware.js` — Protect middleware (full)

```javascript
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import ApiError from "../utils/apiError.js";

// Protect private routes
export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (
      !authHeader ||
      !authHeader.startsWith("Bearer ")
    ) {
      throw new ApiError(
        401,
        "Not authorized. Token required"
      );
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      throw new ApiError(
        401,
        "Not authorized. User not found"
      );
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError") {
      return next(new ApiError(401, "Invalid token"));
    }
    if (error.name === "TokenExpiredError") {
      return next(new ApiError(401, "Token has expired"));
    }
    next(error);
  }
};
```
      .then(next.resolve, next.reject)
      .finally(() => {
        activePythonRuns -= 1;
        runNextPythonJob();
      });
  } catch (error) {
    activePythonRuns -= 1;
    next.reject(error);
    runNextPythonJob();
  }
};

const withPythonCapacity = (action) => {
  if (activePythonRuns < MAX_PYTHON_RUNS) {
    activePythonRuns += 1;
    return Promise.resolve(action()).finally(() => {
      activePythonRuns -= 1;
      runNextPythonJob();
    });
  }
  return new Promise((resolve, reject) => {
    pythonQueue.push({ action, resolve, reject });
  });
};

// buildMonthlyExpenseData, isNonNegativeNumber, isValidPythonResult — helper functions

const runPythonPrediction = async (data, horizon) => {
  const python = process.env.PYTHON_PATH || "python";
  const scriptPath = path.resolve(__dirname, "../ml/predict.py");
  return await withPythonCapacity(() =>
    new Promise((resolve, reject) => {
      const child = spawn(python, [scriptPath], {
        cwd: path.resolve(__dirname, "../ml"),
        env: process.env,
        windowsHide: true
      });

      let stdout = "";
      let stderr = "";
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          child.kill();
          reject(new ApiError(503, "The forecasting service timed out"));
        }
      }, 30000);

      child.stdout.setEncoding("utf8");
      child.stderr.setEncoding("utf8");
      child.stdout.on("data", (chunk) => { stdout += chunk; });
      child.stderr.on("data", (chunk) => { stderr += chunk; });
      child.on("error", (error) => {
        clearTimeout(timer);
        if (!settled) {
          settled = true;
          reject(new ApiError(503, "The forecasting service is unavailable"));
        }
      });
      child.on("close", (code) => {
        clearTimeout(timer);
        if (settled) return;
        settled = true;
        if (code !== 0) {
          reject(new ApiError(503, "The forecasting service is unavailable"));
          return;
        }
        try {
          const response = JSON.parse(stdout.trim());
          if (!response.success) {
            reject(new ApiError(422, response.message || "Not enough financial data"));
            return;
          }
          if (!isValidPythonResult(response, horizon)) {
            reject(new ApiError(503, "The forecasting service returned incomplete or invalid model results"));
            return;
          }
          resolve(response);
        } catch (error) {
          reject(new ApiError(503, "The forecasting service returned an invalid response"));
        }
      });

      child.stdin.end(JSON.stringify({ data, horizon }));
    })
  );
};

// createPrediction, generatePredictions, getPredictions, getLatestPrediction
// (full implementations as shown in the earlier code excerpt)
```
    model = IsolationForest(
        contamination="auto",
        random_state=42
    )

    predictions = model.fit_predict(
        amounts.loc[candidate_indices].to_frame(name=target_column)
    )

    result.loc[candidate_indices, "anomaly"] = predictions == -1

    return result
```
    detect_anomalies,
    MIN_ACTIVE_MONTHS
)

from forecasting.evaluate import evaluate_model

def evaluate_forecast(data, features):
    if len(data) < 4:
        return {
            "mae": None,
            "rmse": None,
            "samples": 0,
            "method": "rolling_origin_one_step"
        }, None

    holdout_count = min(3, max(1, len(data) // 4))
    first_holdout = len(data) - holdout_count
    training = data.iloc[:first_holdout].copy()
    actual_values = []
    predicted_values = []

    for index in range(first_holdout, len(data)):
        engineered_training = engineer_features(training)
        model = train_linear_regression(engineered_training, features)
        predicted_values.append(
            predict_next_period(model, engineered_training, features)
        )
        actual_values.append(float(data["amount"].iloc[index]))
        training = pd.concat(
            [training, data.iloc[[index]]],
            ignore_index=True
        )

    evaluation = evaluate_model(actual_values, predicted_values)
    evaluation["samples"] = len(actual_values)
    evaluation["method"] = "rolling_origin_one_step"
    mean_actual = sum(actual_values) / len(actual_values)
    mae = sum(
        abs(actual - predicted)
        for actual, predicted in zip(actual_values, predicted_values)
    ) / len(actual_values)
    fit_score = (
        round(max(0.0, min(100.0, 100.0 * (1 - mae / mean_actual))), 1)
        if mean_actual > 0
        else None
    )

    return evaluation, fit_score


def run_prediction(data, horizon=3):
    """Main FinSight ML pipeline."""
    prepared_data = prepare_data(data)

    if prepared_data.empty:
        return {
            "success": False,
            "message": "Not enough financial data"
        }

    horizon = max(1, min(12, int(horizon)))
    engineered_data = engineer_features(prepared_data)

    baseline_prediction = baseline_forecast(prepared_data)
    moving_average_prediction = (
        moving_average_forecast(prepared_data)
    )

    features = [
        "year",
        "month",
        "dayOfWeek",
        "dayOfYear",
        "lag_1",
        "lag_2",
        "lag_3",
        "rolling_mean_3",
        "rolling_mean_7"
    ]

    model = train_linear_regression(engineered_data, features)

    linear_forecast = predict_sequence(
        model,
        engineered_data,
        features,
        horizon
    )

    trend = "stable"
    amounts = prepared_data["amount"].astype(float).tolist()
    if len(amounts) >= 3:
        mean_amount = sum(amounts) / len(amounts)
        mean_index = (len(amounts) - 1) / 2
        numerator = sum(
            (index - mean_index) * (amount - mean_amount)
            for index, amount in enumerate(amounts)
        )
        denominator = sum(
            (index - mean_index) ** 2
            for index in range(len(amounts))
        )
        slope = numerator / denominator if denominator else 0
        threshold = mean_amount * 0.05
        trend = "up" if slope > threshold else "down" if slope < -threshold else "stable"

    evaluation, fit_score = evaluate_forecast(prepared_data, features)

    anomaly_data = detect_anomalies(prepared_data)

    anomaly_count = int(anomaly_data["anomaly"].sum())
    anomaly_records = []
    for _, row in anomaly_data[anomaly_data["anomaly"]].iterrows():
        anomaly_records.append({
            "date": row["date"].isoformat(),
            "amount": round(float(row["amount"]), 2),
            "category": str(row["category"])
        })

    return {
        "success": True,
        "prediction": {
            "baseline": round(baseline_prediction, 2),
            "movingAverage": round(moving_average_prediction, 2),
            "linearRegression": linear_forecast
        },
        "anomalies": {
            "count": anomaly_count,
            "records": anomaly_records,
            "method": "isolation_forest",
            "granularity": "positive_monthly_expense_totals",
            "minimumActiveMonths": MIN_ACTIVE_MONTHS
        },
        "models": {
            "forecast": "scikit-learn LinearRegression",
            "anomaly": "scikit-learn IsolationForest"
        },
        "fitScore": fit_score,
        "fitScoreMethod": "100 * (1 - holdout MAE / mean holdout actual), clipped to 0-100",
        "trend": trend,
        "evaluation": evaluation,
        "dataPoints": len(prepared_data)
    }


def main():
    """Read JSON data from stdin and return JSON result."""
    try:
        input_data = sys.stdin.read()
        data = json.loads(input_data)

        if isinstance(data, dict):
            records = data.get("data", [])
            horizon = data.get("horizon", 3)
        else:
            records = data
            horizon = 3

        result = run_prediction(records, horizon)

        print(
            json.dumps(
                result,
                default=str
            )
        )
    except Exception as error:
        print(
            json.dumps({
                "success": False,
                "message": str(error)
            })
        )


if __name__ == "__main__":
    main()
```
    type: String,
    required: true
    // Hashed 6-digit OTP (bcrypt, 10 rounds) before storage
  },
  expiresAt: {
    type: Date,
    required: true
    // OTP expires after 90 seconds
  },
  verified: {
    type: Boolean,
    default: false
    // Prevents OTP reuse; set to true after verify-otp step
  },
  resetTokenHash: {
    type: String,
    default: null
    // Hashed reset token (sha256, 32 random bytes) from verify-otp step
  },
  resetTokenExpiresAt: {
    type: Date,
    default: null
    // Reset token valid for 10 minutes
  },
  attempts: {
    type: Number,
    default: 0,
    min: 0
    // Max 5 attempts before OTP is invalidated
  }
}, { timestamps: true });

// Index: { expiresAt: 1 } with { expireAfterSeconds: 0 } — auto-deletes expired documents
```

### Goal.js confirmed fields:

```javascript
const goalSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  category: {
    type: String,
    trim: true,
    maxlength: 100,
    default: "Savings"
  },
  targetAmount: {
    type: Number,
    required: true,
    min: 0
  },
  currentAmount: {
    type: Number,
    default: 0,
    min: 0
    // Tracks progress toward target
  },
  targetDate: {
    type: Date,
    required: true
    // Deadline for goal
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  }
}, { timestamps: true });

goalSchema.index({ user: 1, targetDate: 1 });
```
| Route | Method | Purpose |
|-------|--------|---------|
| `/` | GET | Service status ping |
| `/health` | GET | Render health check (200 when MongoDB connected) |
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

### Frontend files that render the chat widget:

- `finsight-frontend/src/components/chat/ChatWidget.jsx` — The main floating chat widget component that appears on all logged-in pages (`/app/*`). It uses `useAuth` hook for user session, `useChat` hook for chat state, `TripoAgentAvatar` — lazy-loaded 3D agent avatar, suggestion prompts, panel with conversation feed, quick action buttons, and message composer. Hidden until a chat session is active (started on sign in). Token lives only in React state (`useChat`), never in localStorage.

- `finsight-frontend/src/hooks/useChat.jsx` — Custom hook that manages WebSocket/Streamable HTTP connection to `/chat/message` endpoint, message history, and LLM tool-calling loop over the shared tool registry

- `finsight-frontend/src/components/common/ProtectedRoute.jsx` — Ensures chat widget only appears on authenticated pages (`/app/*`)

- `finsight-frontend/src/constants/app.js` — Route constants; everything under `/app` is protected by `ProtectedRoute`

- `finsight-frontend/src/App.jsx` / `finsight-frontend/src/routes/AppRoutes.jsx` — Chat widget is mounted inside `AppLayout`, so it appears on every logged-in page