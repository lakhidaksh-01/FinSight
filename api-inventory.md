# FinSight API Inventory

> **Source:** `backend-v1/` — read-only analysis, no code modified.  
> **Base URL:** `https://<host>` (dev: `http://localhost:<PORT>`)  
> **Auth scheme:** `Authorization: Bearer <JWT>` — JWTs are signed with `JWT_SECRET`, expire in **7 days**.  
> **Rate limiting:** Auth endpoints — 20 req / 15 min per IP (`express-rate-limit`).  
> **CORS:** `https://fin-sight-ten-zeta.vercel.app`, `http://localhost:5173`, `FRONTEND_URL` env var.  
> **Body limits:** JSON & URL-encoded bodies capped at **1 MB**.

---

## Conventions

| Symbol | Meaning |
|--------|---------|
| `*` | Required field |
| `?` | Optional field |
| `🔒` | JWT Bearer token required |
| `🌐` | Public (no auth) |

**Pagination** (when `page`/`limit` query params are provided):

```json
{
  "success": true,
  "data": {
    "items": [...],
    "pagination": { "page": 1, "limit": 20, "total": 42, "pages": 3 },
    "summary": { ... }
  }
}
```

**Error shape** (all endpoints):

```json
{ "success": false, "message": "Human-readable error", "errors": [...] }
```

---

## 1. System

### `GET /`
> Health ping — no auth required.

| | |
|---|---|
| **Auth** | 🌐 Public |
| **Params** | — |
| **Response `200`** | `{ success: true, message: "FinSight API is running" }` |

---

### `GET /health`
> Deep health check — also checks MongoDB connection state.

| | |
|---|---|
| **Auth** | 🌐 Public |
| **Params** | — |
| **Response `200`** | `{ success: true, status: "healthy", database: "connected" }` |
| **Response `503`** | `{ success: false, status: "unhealthy", database: "unavailable" }` |

---

## 2. Auth — `/api/auth`

> All auth endpoints are rate-limited: **20 requests / 15 min per IP**.

### `POST /api/auth/register`
> Create a new user account and receive a JWT.

| | |
|---|---|
| **Auth** | 🌐 Public |

**Request body:**

```json
{
  "email":    "* string — valid email, normalised to lowercase",
  "password": "* string — min 8 characters"
}
```

**Response `201`:**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "token": "<JWT, 7-day expiry>",
    "user": { "id": "<ObjectId>", "email": "user@example.com" }
  }
}
```

**Errors:** `400` email already registered / validation failure.

---

### `POST /api/auth/login`
> Authenticate an existing user and receive a JWT.

| | |
|---|---|
| **Auth** | 🌐 Public |

**Request body:**

```json
{
  "email":    "* string — valid email",
  "password": "* string"
}
```

**Response `200`:**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "<JWT, 7-day expiry>",
    "user": { "id": "<ObjectId>", "email": "user@example.com" }
  }
}
```

**Errors:** `401` invalid credentials.

---

### `POST /api/auth/forgot-password`
> Send a 6-digit OTP to the user's email (expires in **90 seconds**). Always returns the same message regardless of whether the email exists (anti-enumeration).

| | |
|---|---|
| **Auth** | 🌐 Public |

**Request body:**

```json
{
  "email": "* string — valid email"
}
```

**Response `200`:**

```json
{
  "success": true,
  "message": "If an account with that email exists, an OTP has been sent."
}
```

---

### `POST /api/auth/verify-otp`
> Verify the 6-digit OTP and receive a short-lived `resetToken` (valid **10 minutes**). Max **5 attempts** before the OTP is invalidated.

| | |
|---|---|
| **Auth** | 🌐 Public |

**Request body:**

```json
{
  "email": "* string — valid email",
  "otp":   "* string — exactly 6 numeric digits"
}
```

**Response `200`:**

```json
{
  "success": true,
  "message": "OTP verified successfully",
  "data": { "resetToken": "<hex string>" }
}
```

**Errors:** `400` invalid/expired OTP · `429` too many OTP attempts.

---

### `POST /api/auth/reset-password`
> Set a new password using the `resetToken` from `/verify-otp`.

| | |
|---|---|
| **Auth** | 🌐 Public |

**Request body:**

```json
{
  "email":       "* string — valid email",
  "resetToken":  "* string — token from /verify-otp",
  "newPassword": "* string — min 8 characters"
}
```

**Response `200`:**

```json
{
  "success": true,
  "message": "Password reset successfully"
}
```

**Errors:** `400` invalid/expired reset request.

---

## 3. Profile — `/api/profile`

### `GET /api/profile`
> Get the authenticated user's profile (password excluded).

| | |
|---|---|
| **Auth** | 🔒 JWT required |
| **Params** | — |

**Response `200`:**

```json
{
  "success": true,
  "data": {
    "_id": "<ObjectId>",
    "email": "user@example.com",
    "name": "John Doe",
    "currency": "INR",
    "preferences": {},
    "createdAt": "<ISO8601>",
    "updatedAt": "<ISO8601>"
  }
}
```

---

### `PUT /api/profile`
> Update the authenticated user's profile. Currency cannot be changed once any financial record (expense / income / budget / goal) exists.

| | |
|---|---|
| **Auth** | 🔒 JWT required |

**Request body** (all fields optional):

```json
{
  "name":        "? string — max 100 chars",
  "currency":    "? enum: INR | USD | CAD | EUR | GBP",
  "preferences": "? object — free-form"
}
```

**Response `200`:**

```json
{
  "success": true,
  "message": "Profile updated successfully",
  "data": { /* updated User object, password excluded */ }
}
```

**Errors:** `409` currency cannot be changed after financial records exist.

---

## 4. Expenses — `/api/expenses`

### `POST /api/expenses`
> Create a new expense record.

| | |
|---|---|
| **Auth** | 🔒 JWT required |

**Request body:**

```json
{
  "amount":      "* number — > 0.01",
  "category":    "* string — max 100 chars",
  "description": "? string — max 500 chars",
  "notes":       "? string — max 1000 chars",
  "date":        "? ISO 8601 date — defaults to now"
}
```

**Response `201`:**

```json
{
  "success": true,
  "message": "Expense added successfully",
  "data": {
    "_id": "<ObjectId>",
    "user": "<ObjectId>",
    "amount": 150.5,
    "category": "Food",
    "description": "Lunch",
    "notes": "",
    "date": "<ISO8601>",
    "createdAt": "<ISO8601>",
    "updatedAt": "<ISO8601>"
  }
}
```

---

### `GET /api/expenses`
> List expenses for the authenticated user, with filtering, sorting, search, and pagination.

| | |
|---|---|
| **Auth** | 🔒 JWT required |

**Query params** (all optional):

| Param | Type | Constraint | Description |
|-------|------|-----------|-------------|
| `category` | string | max 100 | Filter by exact category |
| `startDate` | ISO 8601 | — | Lower bound on `date` |
| `endDate` | ISO 8601 | — | Upper bound on `date` (inclusive, end-of-day) |
| `timeZone` | string | IANA tz | Used for `thisMonth` summary calc |
| `search` | string | max 100 | Searches `description`, `category`, `notes`, `amount` |
| `page` | integer | ≥ 1 | Pagination page (default: 1) |
| `limit` | integer | 1–100 | Items per page (default: 20) |
| `sort` | enum | `newest` \| `oldest` \| `highest` \| `lowest` | Default: `newest` |

**Response `200`** (paginated when `page`/`limit` supplied):

```json
{
  "success": true,
  "data": {
    "items": [ /* Expense objects */ ],
    "pagination": { "page": 1, "limit": 20, "total": 42, "pages": 3 },
    "summary": {
      "total": 1234.56,
      "count": 42,
      "average": 29.4,
      "largest": { /* Expense object */ },
      "thisMonth": 500.0,
      "categories": [
        { "category": "Food", "amount": 300.0, "count": 10 }
      ]
    }
  }
}
```

---

### `GET /api/expenses/:id`
> Get a single expense by MongoDB ObjectId.

| | |
|---|---|
| **Auth** | 🔒 JWT required |
| **Path param** | `:id` — valid MongoDB ObjectId |

**Response `200`:** `{ success: true, data: { /* Expense object */ } }`  
**Errors:** `404` not found · `400` invalid ObjectId.

---

### `PUT /api/expenses/:id`
> Update an expense. All fields are optional (partial update).

| | |
|---|---|
| **Auth** | 🔒 JWT required |
| **Path param** | `:id` — valid MongoDB ObjectId |

**Request body** (all optional):

```json
{
  "amount":      "? number — > 0.01",
  "category":    "? string — max 100 chars (cannot be empty string)",
  "description": "? string — max 500 chars",
  "notes":       "? string — max 1000 chars",
  "date":        "? ISO 8601 date"
}
```

**Response `200`:** `{ success: true, message: "Expense updated successfully", data: { /* updated Expense */ } }`

---

### `DELETE /api/expenses/:id`
> Delete a single expense.

| | |
|---|---|
| **Auth** | 🔒 JWT required |
| **Path param** | `:id` — valid MongoDB ObjectId |

**Response `200`:** `{ success: true, message: "Expense deleted successfully" }`

---

### `DELETE /api/expenses`
> Delete **all** expenses belonging to the authenticated user. Irreversible.

| | |
|---|---|
| **Auth** | 🔒 JWT required |
| **Params** | — |

**Response `200`:** `{ success: true, message: "All expenses deleted successfully" }`

---

## 5. Income — `/api/income`

### `POST /api/income`
> Create a new income record.

| | |
|---|---|
| **Auth** | 🔒 JWT required |

**Request body:**

```json
{
  "amount":      "* number — > 0.01",
  "category":    "* string — max 100 chars",
  "description": "? string — max 500 chars",
  "date":        "? ISO 8601 date — defaults to now"
}
```

**Response `201`:**

```json
{
  "success": true,
  "message": "Income added successfully",
  "data": {
    "_id": "<ObjectId>",
    "user": "<ObjectId>",
    "amount": 5000.0,
    "category": "Salary",
    "description": "Monthly pay",
    "date": "<ISO8601>",
    "createdAt": "<ISO8601>",
    "updatedAt": "<ISO8601>"
  }
}
```

---

### `GET /api/income`
> List income records for the authenticated user, with filtering, sorting, search, and pagination.

| | |
|---|---|
| **Auth** | 🔒 JWT required |

**Query params** (all optional):

| Param | Type | Constraint | Description |
|-------|------|-----------|-------------|
| `category` | string | max 100 | Filter by exact category |
| `startDate` | ISO 8601 | — | Lower bound on `date` |
| `endDate` | ISO 8601 | — | Upper bound on `date` (inclusive, end-of-day) |
| `timeZone` | string | IANA tz | Used for `thisMonth` summary calc |
| `search` | string | max 100 | Searches `description`, `category`, `amount` |
| `page` | integer | ≥ 1 | Pagination page (default: 1) |
| `limit` | integer | 1–100 | Items per page (default: 20) |
| `sort` | enum | `newest` \| `oldest` \| `highest` \| `lowest` | Default: `newest` |

**Response `200`:** Same paginated shape as `GET /api/expenses` (summary includes `thisMonth`, `categories`, `largest`).

---

### `GET /api/income/:id`
> Get a single income record.

| | |
|---|---|
| **Auth** | 🔒 JWT required |
| **Path param** | `:id` — valid MongoDB ObjectId |

**Response `200`:** `{ success: true, data: { /* Income object */ } }`

---

### `PUT /api/income/:id`
> Update an income record. All fields optional.

| | |
|---|---|
| **Auth** | 🔒 JWT required |
| **Path param** | `:id` — valid MongoDB ObjectId |

**Request body** (all optional):

```json
{
  "amount":      "? number — > 0.01",
  "category":    "? string — max 100 chars",
  "description": "? string — max 500 chars",
  "date":        "? ISO 8601 date"
}
```

**Response `200`:** `{ success: true, message: "Income updated successfully", data: { /* updated Income */ } }`

---

### `DELETE /api/income/:id`
> Delete a single income record.

| | |
|---|---|
| **Auth** | 🔒 JWT required |
| **Path param** | `:id` — valid MongoDB ObjectId |

**Response `200`:** `{ success: true, message: "Income deleted successfully" }`

---

## 6. Budgets — `/api/budgets`

### `POST /api/budgets`
> Create a budget for a specific category, month, and year. The combination of `(user, category, month, year)` is unique-indexed — duplicates will fail.

| | |
|---|---|
| **Auth** | 🔒 JWT required |

**Request body:**

```json
{
  "category": "* string — max 100 chars",
  "amount":   "* number — > 0.01",
  "month":    "* integer — 1–12",
  "year":     "* integer — ≥ 2000"
}
```

**Response `201`:**

```json
{
  "success": true,
  "message": "Budget created successfully",
  "data": {
    "_id": "<ObjectId>",
    "user": "<ObjectId>",
    "category": "Food",
    "amount": 5000.0,
    "month": 11,
    "year": 2026,
    "createdAt": "<ISO8601>",
    "updatedAt": "<ISO8601>"
  }
}
```

---

### `GET /api/budgets`
> List budgets for the authenticated user.

| | |
|---|---|
| **Auth** | 🔒 JWT required |

**Query params** (all optional):

| Param | Type | Constraint |
|-------|------|-----------|
| `month` | integer | 1–12 |
| `year` | integer | ≥ 2000 |
| `search` | string | max 100 |
| `page` | integer | ≥ 1 |
| `limit` | integer | 1–100 |

**Response `200`** (paginated when `page`/`limit` supplied):

```json
{
  "success": true,
  "data": {
    "items": [ /* Budget objects */ ],
    "pagination": { "page": 1, "limit": 20, "total": 5, "pages": 1 }
  }
}
```

---

### `GET /api/budgets/:id`
> Get a single budget.

| | |
|---|---|
| **Auth** | 🔒 JWT required |
| **Path param** | `:id` — valid MongoDB ObjectId |

**Response `200`:** `{ success: true, data: { /* Budget object */ } }`

---

### `PUT /api/budgets/:id`
> Update a budget. All fields optional.

| | |
|---|---|
| **Auth** | 🔒 JWT required |
| **Path param** | `:id` — valid MongoDB ObjectId |

**Request body** (all optional):

```json
{
  "category": "? string — max 100 chars",
  "amount":   "? number — > 0.01",
  "month":    "? integer — 1–12",
  "year":     "? integer — ≥ 2000"
}
```

**Response `200`:** `{ success: true, message: "Budget updated successfully", data: { /* updated Budget */ } }`

---

### `DELETE /api/budgets/:id`
> Delete a budget.

| | |
|---|---|
| **Auth** | 🔒 JWT required |
| **Path param** | `:id` — valid MongoDB ObjectId |

**Response `200`:** `{ success: true, message: "Budget deleted successfully" }`

---

## 7. Goals — `/api/goals`

### `POST /api/goals`
> Create a savings goal.

| | |
|---|---|
| **Auth** | 🔒 JWT required |

**Request body:**

```json
{
  "name":          "* string — max 100 chars",
  "targetAmount":  "* number — > 0.01",
  "targetDate":    "* ISO 8601 date",
  "category":      "? string — max 100 chars (default: \"Savings\")",
  "currentAmount": "? number — ≥ 0 (default: 0)",
  "description":   "? string — max 500 chars"
}
```

**Response `201`:**

```json
{
  "success": true,
  "message": "Goal created successfully",
  "data": {
    "_id": "<ObjectId>",
    "user": "<ObjectId>",
    "name": "Emergency Fund",
    "category": "Savings",
    "targetAmount": 100000.0,
    "currentAmount": 0.0,
    "targetDate": "<ISO8601>",
    "description": "",
    "createdAt": "<ISO8601>",
    "updatedAt": "<ISO8601>"
  }
}
```

---

### `GET /api/goals`
> List goals for the authenticated user.

| | |
|---|---|
| **Auth** | 🔒 JWT required |

**Query params** (all optional):

| Param | Type | Constraint |
|-------|------|-----------|
| `search` | string | max 100 |
| `page` | integer | ≥ 1 |
| `limit` | integer | 1–100 |

**Response `200`** (paginated when `page`/`limit` supplied):

```json
{
  "success": true,
  "data": {
    "items": [ /* Goal objects */ ],
    "pagination": { "page": 1, "limit": 20, "total": 3, "pages": 1 }
  }
}
```

---

### `GET /api/goals/:id`
> Get a single goal.

| | |
|---|---|
| **Auth** | 🔒 JWT required |
| **Path param** | `:id` — valid MongoDB ObjectId |

**Response `200`:** `{ success: true, data: { /* Goal object */ } }`

---

### `PUT /api/goals/:id`
> Update a goal. All fields optional.

| | |
|---|---|
| **Auth** | 🔒 JWT required |
| **Path param** | `:id` — valid MongoDB ObjectId |

**Request body** (all optional):

```json
{
  "name":          "? string — max 100 chars (cannot be empty string)",
  "category":      "? string — max 100 chars",
  "targetAmount":  "? number — > 0.01",
  "currentAmount": "? number — ≥ 0",
  "targetDate":    "? ISO 8601 date",
  "description":   "? string — max 500 chars"
}
```

**Response `200`:** `{ success: true, message: "Goal updated successfully", data: { /* updated Goal */ } }`

---

### `DELETE /api/goals/:id`
> Delete a goal.

| | |
|---|---|
| **Auth** | 🔒 JWT required |
| **Path param** | `:id` — valid MongoDB ObjectId |

**Response `200`:** `{ success: true, message: "Goal deleted successfully" }`

---

## 8. Analytics — `/api/analytics`

> All analytics endpoints accept optional `startDate` / `endDate` query params for date-range filtering.

### `GET /api/analytics/dashboard`
> Aggregate totals across all income and expenses.

| | |
|---|---|
| **Auth** | 🔒 JWT required |

**Query params** (all optional):

| Param | Type | Description |
|-------|------|-------------|
| `startDate` | ISO 8601 | Lower bound on transaction `date` |
| `endDate` | ISO 8601 | Upper bound on transaction `date` |

**Response `200`:**

```json
{
  "success": true,
  "data": {
    "totalIncome": 50000.0,
    "totalExpenses": 32000.0,
    "savings": 18000.0,
    "savingsRate": 36.0
  }
}
```

---

### `GET /api/analytics/spending`
> Expense totals broken down by category.

| | |
|---|---|
| **Auth** | 🔒 JWT required |

**Query params:** Same as `/dashboard` (`startDate`, `endDate`).

**Response `200`:**

```json
{
  "success": true,
  "data": {
    "totalExpenses": 32000.0,
    "categoryTotals": {
      "Food": 8000.0,
      "Transport": 3000.0
    }
  }
}
```

---

### `GET /api/analytics/savings`
> Savings summary (income minus expenses).

| | |
|---|---|
| **Auth** | 🔒 JWT required |

**Query params:** Same as `/dashboard` (`startDate`, `endDate`).

**Response `200`:**

```json
{
  "success": true,
  "data": {
    "income": 50000.0,
    "expenses": 32000.0,
    "savings": 18000.0,
    "savingsRate": 36.0
  }
}
```

---

## 9. Predictions — `/api/predictions`

> Uses a Python ML backend (`scikit-learn LinearRegression` for forecasting, `IsolationForest` for anomaly detection). Requires at least **3 months** of non-zero expense history.

### `POST /api/predictions`
> Generate a spending forecast. Creates one `Prediction` document per forecasted month and returns aggregated results.

| | |
|---|---|
| **Auth** | 🔒 JWT required |

**Request body** (all optional):

```json
{
  "historyMonths": "? enum: 3 | 6 | 12 — months of history to train on (default: 6)",
  "horizon":       "? integer 1–12 — months to forecast ahead (default: 3)",
  "timeZone":      "? string — IANA timezone (default: server local)"
}
```

**Response `200`:**

```json
{
  "success": true,
  "message": "Forecast generated successfully",
  "data": {
    "forecasts": [
      {
        "_id": "<ObjectId>",
        "predictionType": "expense_forecast",
        "predictedAmount": 32500.0,
        "period": "Dec 26",
        "model": "scikit-learn LinearRegression",
        "metadata": {
          "runId": "<UUID>",
          "baseline": 30000.0,
          "movingAverage": 31000.0,
          "trend": "up",
          "fitScore": 85.4,
          "fitScoreMethod": "r2",
          "historyMonths": 6,
          "horizon": 3,
          "dataPoints": 6,
          "anomalyCount": 1,
          "anomalies": [{ "date": "2026-08-01", "amount": 55000.0, "category": "Expense" }],
          "anomalyMethod": "isolation_forest",
          "anomalyModel": "scikit-learn IsolationForest",
          "anomalyGranularity": "positive_monthly_expense_totals",
          "anomalyMinimumMonths": 5,
          "evaluation": { "samples": 3, "method": "rolling_origin_one_step", "mae": 1200.0, "rmse": 1500.0 }
        }
      }
    ],
    "prediction": {
      "linearRegression": [32500.0, 33000.0, 33500.0],
      "baseline": 30000.0,
      "movingAverage": 31000.0
    },
    "trend": "up",
    "fitScore": 85.4,
    "fitScoreMethod": "r2",
    "dataPoints": 6,
    "models": {
      "forecast": "scikit-learn LinearRegression",
      "anomaly": "scikit-learn IsolationForest"
    },
    "anomalies": [ /* anomaly records */ ],
    "anomalyCount": 1,
    "anomalyMethod": "isolation_forest",
    "anomalyModel": "scikit-learn IsolationForest",
    "anomalyGranularity": "positive_monthly_expense_totals",
    "anomalyMinimumMonths": 5,
    "evaluation": { "samples": 3, "method": "rolling_origin_one_step", "mae": 1200.0, "rmse": 1500.0 }
  }
}
```

**Errors:** `422` insufficient data (< 3 months) · `503` Python ML service unavailable or timed out (30 s timeout).

---

### `GET /api/predictions`
> List stored prediction records for the authenticated user.

| | |
|---|---|
| **Auth** | 🔒 JWT required |

**Query params** (all optional):

| Param | Type | Constraint | Description |
|-------|------|-----------|-------------|
| `predictionType` | string | max 100 | Filter: `expense_forecast` \| `monthly_savings` \| `category_spending` |
| `page` | integer | ≥ 1 | Default: 1 |
| `limit` | integer | 1–100 | Default: 20 |

**Response `200`** (paginated when `page`/`limit` supplied, sorted by `createdAt DESC`):

```json
{
  "success": true,
  "data": {
    "items": [ /* Prediction objects */ ],
    "pagination": { "page": 1, "limit": 20, "total": 9, "pages": 1 }
  }
}
```

---

### `GET /api/predictions/latest`
> Get the single most recently created prediction for the user.

| | |
|---|---|
| **Auth** | 🔒 JWT required |
| **Params** | — |

**Response `200`:**

```json
{
  "success": true,
  "data": { /* Prediction object */ }
}
```

**Errors:** `404` no predictions found yet.

---

## Endpoint Summary Table

| # | Method | Route | Auth | Status Codes |
|---|--------|-------|------|-------------|
| 1 | GET | `/` | 🌐 | 200 |
| 2 | GET | `/health` | 🌐 | 200, 503 |
| 3 | POST | `/api/auth/register` | 🌐 | 201, 400 |
| 4 | POST | `/api/auth/login` | 🌐 | 200, 400, 401 |
| 5 | POST | `/api/auth/forgot-password` | 🌐 | 200, 400 |
| 6 | POST | `/api/auth/verify-otp` | 🌐 | 200, 400, 429 |
| 7 | POST | `/api/auth/reset-password` | 🌐 | 200, 400 |
| 8 | GET | `/api/profile` | 🔒 | 200, 401, 404 |
| 9 | PUT | `/api/profile` | 🔒 | 200, 401, 409 |
| 10 | POST | `/api/expenses` | 🔒 | 201, 400, 401 |
| 11 | GET | `/api/expenses` | 🔒 | 200, 401 |
| 12 | GET | `/api/expenses/:id` | 🔒 | 200, 400, 401, 404 |
| 13 | PUT | `/api/expenses/:id` | 🔒 | 200, 400, 401, 404 |
| 14 | DELETE | `/api/expenses/:id` | 🔒 | 200, 400, 401, 404 |
| 15 | DELETE | `/api/expenses` | 🔒 | 200, 401 |
| 16 | POST | `/api/income` | 🔒 | 201, 400, 401 |
| 17 | GET | `/api/income` | 🔒 | 200, 401 |
| 18 | GET | `/api/income/:id` | 🔒 | 200, 400, 401, 404 |
| 19 | PUT | `/api/income/:id` | 🔒 | 200, 400, 401, 404 |
| 20 | DELETE | `/api/income/:id` | 🔒 | 200, 400, 401, 404 |
| 21 | POST | `/api/budgets` | 🔒 | 201, 400, 401 |
| 22 | GET | `/api/budgets` | 🔒 | 200, 401 |
| 23 | GET | `/api/budgets/:id` | 🔒 | 200, 400, 401, 404 |
| 24 | PUT | `/api/budgets/:id` | 🔒 | 200, 400, 401, 404 |
| 25 | DELETE | `/api/budgets/:id` | 🔒 | 200, 400, 401, 404 |
| 26 | POST | `/api/goals` | 🔒 | 201, 400, 401 |
| 27 | GET | `/api/goals` | 🔒 | 200, 401 |
| 28 | GET | `/api/goals/:id` | 🔒 | 200, 400, 401, 404 |
| 29 | PUT | `/api/goals/:id` | 🔒 | 200, 400, 401, 404 |
| 30 | DELETE | `/api/goals/:id` | 🔒 | 200, 400, 401, 404 |
| 31 | GET | `/api/analytics/dashboard` | 🔒 | 200, 401 |
| 32 | GET | `/api/analytics/spending` | 🔒 | 200, 401 |
| 33 | GET | `/api/analytics/savings` | 🔒 | 200, 401 |
| 34 | POST | `/api/predictions` | 🔒 | 200, 401, 422, 503 |
| 35 | GET | `/api/predictions` | 🔒 | 200, 401 |
| 36 | GET | `/api/predictions/latest` | 🔒 | 200, 401, 404 |

---

*Generated by read-only static analysis of `backend-v1/` — no source files were modified.*
