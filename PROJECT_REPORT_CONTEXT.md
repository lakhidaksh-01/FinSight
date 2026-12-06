# FinSight — PROJECT REPORT CONTEXT

> **Generated from codebase analysis** — all information below is derived from actual source files. "NOT FOUND" is used where information could not be verified from the code.

---
## 1. Overview

**FinSight** is a full-stack personal finance management system designed to help users track income and expenses, manage budgets and financial goals, analyze spending patterns, and receive explainable insights and machine-learning forecasts.

The system combines a React + Vite frontend with a Node.js/Express backend, MongoDB for data storage, JWT-based authentication, rule-based financial insights, and Python-based forecasting and anomaly detection.

- **Live Frontend**: https://fin-sight-ten-zeta.vercel.app
- **Production API**: https://finsight-simh.onrender.com
- **Academic/final-year project** — developed by Daksh Lakhi (B.E. Computer Science, Chitkara University)

---
## 2. Tech Stack with Versions

### Frontend

| Technology | Version | Notes |
|------------|---------|-------|
| React | ^19.2.8 | Core UI library |
| Vite | ^8.3.0 | Build tool and dev server |
| Tailwind CSS | ^4.3.3 | Utility-first CSS framework |
| Axios | ^1.20.0 | HTTP client for API calls |
| React Router | ^7.18.4 | Client-side routing |
| Recharts | ^3.10.1 | Charting library |
| Lucide React | ^1.49.0 | Icon library |
| Sonner | ^2.0.8 | Toast notifications |
| React Hot Toast | — | Toast notifications framework |
| ZOD | ^4.6.5 | Schema validation (frontend) |
| @tanstack/react-query | ^5.104.0 | Data fetching and state management |
| three | ^0.187.0 | 3D library (included) |
| @hookform/resolvers | ^5.9.1 | Form resolution for react-hook-form |

### Backend

| Technology | Version | Notes |
|------------|---------|-------|
| Node.js | ^5.2.1 (express) | Web framework |
| Express.js | ^5.2.1 | REST API framework |
| MongoDB with Mongoose | ^9.10.2 | ODM and database |
| JWT | ^9.0.3 | Authentication tokens |
| bcryptjs | ^3.0.3 | Password hashing |
| express-rate-limit | ^8.7.0 | Rate limiting middleware |
| express-validator | ^7.3.2 | Input validation |
| helmet | ^8.3.0 | Security headers |
| nodemailer | ^10.0.13 | Email sending |

### Machine Learning

| Technology | Version/Notes |
|------------|-------------|
| Python | 3.x required |
| scikit-learn | LinearRegression for forecasting, IsolationForest for anomaly detection |

### Deployment

| Platform | Notes |
|----------|-------|
| Vercel | Frontend deployment |
| Render | Backend deployment |
| MongoDB Atlas | Cloud database |

### Development Tools

| Tool | Notes |
|------|-------|
| Git | Version control |
| GitHub | Remote repository |
| VS Code | IDE |
| Jest | Testing framework |
| Supertest | API testing (backend) |
| MongoDB Memory Server | Test database (jest) |
---
## 3. Folder Structure (condensed)

Backend:
- `backend-v1/config/` — db.js, env.js
- `backend-v1/controllers/` — authController, predictionController, expense/income/budget/goal controllers
- `backend-v1/middleware/` — auth, validate, error, rateLimit middleware
- `backend-v1/models/` — User, Expense, Income, Budget, Prediction Mongoose schemas
- `backend-v1/routes/` — express routers for all API modules
- `backend-v1/services/` — authService, predictionService, expense/income/budget/goal/analytics services
- `backend-v1/utils/` — apiError, dateUtils, emailService, pagination, transactionQuery
- `backend-v1/ml/` — Python ML pipeline (predict.py, preprocessing, forecasting, anomaly, predict)
- `backend-v1/app.js` — Express app config (CORS, helmet, routes, error handler)
- `backend-v1/server.js` — starts DB + app

Frontend:
- `finsight-frontend/src/components/` — forms, modals, charts (Recharts), layouts, shared UI
- `finsight-frontend/src/constants/app.js` — ROUTES, STORAGE_KEYS, UNAUTHORIZED_EVENT, CURRENCIES, ANALYTICS_PERIODS, PREDICTION_PERIODS, BUDGET_THRESHOLDS, RISK_THRESHOLDS, MIN_MONTHS_FOR_FORECAST
- `finsight-frontend/src/context/` — AuthContext
- `finsight-frontend/src/hooks/` — useAuth, useAnalytics, usePredictions, useBudgets, useIncome, useExpenses
- `finsight-frontend/src/pages/` — landing, login, register, dashboard, expenses, income, budgets, goals, analytics, predictions, profile
- `finsight-frontend/src/routes/` — route definitions
- `finsight-frontend/src/services/api.js` — Axios wrapper with auth token, error normalization
- `finsight-frontend/src/utils/calculations.js` — pure financial math (sum, percentChange, savingsRate, buildMonthlySeries, buildCombinedSeries, groupByCategory, calculateBudgetSpent, calculateGoalTotals, calculateFinancialHealth, etc.)
- `finsight-frontend/src/utils/insights.js` — rule-based insights and risk assessment
- `finsight-frontend/src/utils/formatDate.js` — date parsing/formatting helpers
- `finsight-frontend/package.json` — dependencies (React 19, Vite 8, Tailwind 4, Recharts 3, etc.)
- `finsight-frontend/vite.config.js` — Vite with React plugin, Tailwind plugin, API proxy /api → localhost:5000

Root-level files:
- `api-inventory.md` — static API documentation
- `FINSIGHT_FRONTEND_KNOWLEDGE.md` — frontend-focused knowledge base
- `project-plan.md` — project timeline and milestones
- `progress.md` — progress tracking
- `README.md` — project overview and getting-started guide
- `node_modules/` — dependencies (not tracked)
- `mcp-server/` — (unknown contents, present in root)
---
## 6. Backend API Endpoints

### Endpoint Summary Table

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

### Auth-protecteds (`🔒`) require valid JWT token in `Authorization: Bearer <token>` header.
### Public (`🌐`) endpoints require no authentication.

### Query Parameters Commonly Used

- **Pagination**: `page` (default: 1), `limit` (default: 20, max: 100)
- **Filtering**: `category`, `startDate`, `endDate`, `search`, `timeZone`, `sort`
- **Budget**: `month` (1-12), `year` (≥2000)
- **Goals**: `search`
- **Analytics**: `startDate`, `endDate`
- **Predictions**: `historyMonths` (3/6/12, default: 6), `horizon` (1-12, default: 3), `predictionType`, `page`, `limit`

### Response Shape (all endpoints)

```json
{
  "success": true,
  "message": "Human-readable status",
  "data": { ... }
}
```

Error shape:
```json
{
  "success": false,
  "message": "Human-readable error",
  "errors": [...]
}
```
```
---
## 5. Frontend

### Routes (from `src/constants/app.js`)

| Route | Path | Access |
|-------|------|--------|
| LANDING | `/` | Public |
| LOGIN | `/login` | Public (guest) |
| REGISTER | `/register` | Public (guest) |
| FORGOT_PASSWORD | `/forgot-password` | Public |
| VERIFY_OTP | `/verify-otp` | Public |
| RESET_PASSWORD | `/reset-password` | Public |
| DASHBOARD | `/app/dashboard` | Authenticated |
| EXPENSES | `/app/expenses` | Authenticated |
| INCOME | `/app/income` | Authenticated |
| BUDGETS | `/app/budgets` | Authenticated |
| GOALS | `/app/goals` | Authenticated |
| ANALYTICS | `/app/analytics` | Authenticated |
| PREDICTIONS | `/app/predictions` | Authenticated |
| PROFILE | `/app/profile` | Authenticated |

### Key Hooks

| Hook | Primary Data Source | Key Returns |
|------|---------------------|-------------|
| `useAuth` | JWT auth / API auth | `user`, `login`, `logout`, `loading` |
| `useAnalytics` | `/api/analytics/dashboard` + local calculations | `summary`, `series`, `categoryBreakdown`, `comparison`, `health`, `insights`, `anomalies`, `risk` |
| `useBudgets` | `/api/budgets` + local calculations | `budgets`, `period`, `createBudget`, `updateBudget`, `deleteBudget` |
| `useIncome` | `/api/income` | `incomes`, `filters`, `createIncome`, `updateIncome`, `deleteIncome` |
| `useExpenses` | `/api/expenses` | `expenses`, `filters`, `createExpense`, `updateExpense`, `deleteExpense` |
| `useGoals` | `/api/goals` | `goals`, `createGoal`, `updateGoal`, `deleteGoal`, `addProgress` |
| `usePredictions` | `/api/predictions` + local forecasting | `forecast`, `chartSeries`, `fitScore`, `anomalies`, `generating`, `generate` |

### Key Utilities

| File | Purpose |
|------|---------|
| `src/utils/calculations.js` | Pure financial math: `sumAmount`, `percentChange`, `savingsRateOf`, `buildMonthlySeries`, `buildCombinedSeries`, `groupByCategory`, `calculateBudgetSpent`, `calculateGoalTotals`, `calculateFinancialHealth` |
| `src/utils/insights.js` | Rule-based explainable insights: savings-rate, spending-momentum, category-concentration, budget-breaches, goal-deadline, anomaly, risk-summary |
| `src/utils/formatDate.js` | Date parsing/formatting: `parseDate`, `formatDate`, `toMonthKey`, `toInputDate`, `isToday`, `daysUntil` |
| `src/services/api.js` | Axios wrapper with base URL from `VITE_API_BASE_URL`, bearer token attachment, response envelope unwrapping, error normalization, 401 → session clear |

### Chart Components (Recharts)

| Chart | Data Format | Description |
|-------|-------------|-------------|
| `TrendChart` | `{key, date, label, income, expenses, savings}[]` | Line/area chart of monthly income/expenses/savings |
| `CategoryChart` | `{category, amount, count, percentage}[]` | Donut chart of spending by category |
| `IncomeExpenseChart` | `{label, income, expenses}[]` | Bar chart comparing income vs expenses per month |
| `SavingsChart` | Same as CategoryChart but for savings | Savings over time chart |
| `PredictionChart` | Mixed historical + forecast | Historical expenses + projected future spending |
```
---
## 4. Architecture and Data Flow

```
┌─────────────────────┐
│         User        │
│   (browser/device)  │
└──────────┬──────────┘
           │
           ▼
 ┌─────────────────────────────┐
 │   React + Vite Frontend     │
 │   (Vercel — production)     │
 │   • SPA with client-side    │
 │     routing (React Router)  │
 │   • API calls via Axios   │
 │     through /api proxy    │
 │   • Recharts for charts   │
 │   • Tailwind CSS for UI   │
 └──────────┬─────────────────────┘
           │  HTTPS / same-origin (dev: /api → localhost:5000)
           ▼
 ┌─────────────────────────────┐
 │   Node.js + Express Backend │
 │   (Render — production)     │
 │   • HTTPS endpoint         │
 │   • REST API under /api/*  │
 │   • JWT auth (7-day expiry)│
 │   • Rate limiting (20/15min)│
 │   • CORS configured for    │
 │     frontend origin        │
 │   • Helmet security headers│
 └──────────┬─────────────────────┘
           │
           ▼
 ┌───────────────────────┐
 │   MongoDB Atlas       │
 │   • Users collection  │
 │   • Expenses collection│
 │   • Income collection │
 │   • Budgets collection│
 │   • Goals collection  │
 │   • Predictions col.  │
 └───────────────────────┘
           │
           ▼
 ┌───────────────────────┐
 │   Python ML Layer     │
 │   (scikit-learn)      │
 │   • predict.py        │
 │   • LinearRegression  │
 │   • IsolationForest   │
 │   • 30-second timeout │
 └───────────────────────┘
```

### Key Data Flow Patterns

1. **Authentication Flow**:
   - User registers/login → JWT token issued (7-day expiry)
   - Token sent as `Authorization: Bearer <token>` header
   - `protect` middleware verifies token, attaches `req.user`
   - Protected routes return 401 if no valid token

2. **Password Reset OTP Flow**:
   - `POST /api/auth/forgot-password` → sends 6-digit OTP via email (90-second expiry)
   - `POST /api/auth/verify-otp` → verifies OTP, returns `resetToken`
   - `POST /api/auth/reset-password` → sets new password using `resetToken`
   - OTP hash stored in `PasswordReset` collection, max 5 attempts, anti-enumeration

3. **Expense/Income CRUD Flow**:
   - Frontend form → `POST /api/expenses/income` (with JWT) → service creates MongoDB doc
   - List view → `GET /api/expenses/income` with query filters → paginated results
   - Local UI calculations use `utils/calculations.js` pure functions

4. **ML Prediction Flow**:
   - User selects history months (3/6/12) and forecast horizon (1-12)
   - Frontend fetches expense/income records, builds monthly totals
   - `POST /api/predictions` → backend `runPythonPrediction()`:
     - Spawns Python `predict.py` as child process
     - Sends monthly expense data + horizon
     - 30-second timeout on Python process
     - Validates result structure (scikit-learn LinearRegression + IsolationForest)
   - Successful result → creates `Prediction` documents in MongoDB
   - Results stored with metadata (fitScore, baseline, movingAverage, trend, etc.)

5. **Budget Utilization Flow**:
   - Budgets stored per (user, category, month, year) with unique index
   - Spent amount calculated by filtering expenses by category + month/year
   - `calculateBudgetSpent()` in `utils/calculations.js` performs the filtering
   - UI shows percentage spent, remaining, over-budget/warning flags
```
---
## 12. Limitations

### Known Constraints (derived from code analysis)

1. **Python ML Service Requirements**:
   - Minimum **3 months of non-zero expense history** required before generating a forecast
   - Python process has **30-second timeout** — larger datasets or complex models may time out
   - Result validation is strict — invalid Python output returns `503` service unavailable

2. **Authentication Limitations**:
   - OTP-based password reset has **90-second expiration** — users must act quickly
   - Maximum **5 OTP attempts** before the OTP is invalidated
   - OTP flow is **anti-enumeration** — same message returned whether email exists or not
   - Reset token valid for only **10 minutes**

3. **Currency Constraints**:
   - Currency **cannot be changed** once any financial records (expense/income/budget/goal) exist
   - Attempting to change triggers `409` error with descriptive message

4. **Budget Constraints**:
   - One budget per (user, category, year, month) — unique index prevents duplicates
   - Duplicate creation will fail with Mongoose validation error

5. **Prediction Model Constraints**:
   - Currently only **scikit-learn LinearRegression** for forecasting and **IsolationForest** for anomaly detection
   - Other model constants defined in `predictionModels.js` but not actively used
   - Forecast quality depends on data consistency and sufficient history

6. **Feature Gaps (from future enhancements)**:
   - No **recurring transaction** support
   - No **mobile application** — web-only
   - No **PDF report generation** (mentioned in future enhancements)
   - No **automated financial reports**
   - No **notification/reminder system**
   - Limited AI: rule-based insights only; no AI-powered financial assistant
   - Basic anomaly detection rules; no advanced ML-based anomaly detection beyond IsolationForest

7. **Performance Constraints**:
   - Frontend calculations are **client-side** — heavy data loads may impact browser performance
   - No server-side pagination for chart data — large datasets may slow down chart rendering
   - Python child process spawning per request — not suitable for very high concurrency

8. **Data Integrity Constraints**:
   - `Income` category enum is separate from `Expense` categories — manual alignment needed
   - Budget unique index is compound (`user + category + year + month`) — careful period management required
   - No soft-delete pattern visible — deleting expenses/budgets/goals is irreversible

9. **Timezone Handling**:
   - Timezone-aware operations use `Intl.DateTimeFormat` with browser's resolved timezone
   - Some edge cases may arise across DST transitions or uncommon timezones

10. **Concurrency Issues**:
    - Active Python runs limited to `MAX_PYTHON_RUNS = 2` concurrent executions
    - Queue system in `predictionService.js` prevents more than 2 simultaneous Python processes
    - May cause delays during peak usage periods
```
---
## 11. Setup Steps

### Prerequisites

- **Git**
- **Node.js** (v20+ recommended for Express 5.x)
- **Python 3** (for ML forecasting)
- **MongoDB Atlas** account (or local MongoDB)

### Backend Setup

```bash
# 1. Clone repository
git clone https://github.com/lakhidaksh-01/FinSight.git
cd FinSight

# 2. Install backend dependencies
cd backend-v1
npm install

# 3. Install Python ML dependencies
python -m pip install -r requirements.txt

# 4. Create .env file
cat > .env << 'EOF'
NODE_ENV=development
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
PYTHON_PATH=python  # only if python not in PATH

# SMTP (for password-reset OTP emails)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email
SMTP_PASSWORD=your_app_password
SMTP_FROM=your_email
EOF

# 5. Start the backend
npm run dev  # runs nodemon, server on http://localhost:5000
# or: npm start  # production mode
```

### Frontend Setup

```bash
# 1. In a new terminal
cd finsight-frontend

# 2. Install dependencies
npm install

# 3. Configure API base URL
# For production, set env var:
# VITE_API_BASE_URL=https://finsight-simh.onrender.com/api
# For local dev, the Vite proxy in vite.config.js handles /api → localhost:5000

# 4. Start the frontend
npm run dev  # Vite dev server, normally on http://localhost:5173
```

### Full Development Workflow

1. Start backend: `cd backend-v1 && npm run dev`
2. Start frontend: `cd finsight-frontend && npm run dev`
3. Open browser to `http://localhost:5173`
4. API calls from frontend proxy to `http://localhost:5000/api/*`

### Production Deployment

**Frontend (Vercel)**:
- Project root: `finsight-frontend`
- Build: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_API_BASE_URL` → deployed backend API URL ending in `/api`

**Backend (Render)**:
- Service root directory: `backend-v1`
- Install: Node.js dependencies + Python packages from `requirements.txt`
- Start command: `npm start`
- Required environment variables: `MONGO_URI`, `JWT_SECRET`, `PORT`, `PYTHON_PATH`
- SMTP settings if password-reset email enabled
- Set `PYTHON_PATH` when Python executable not available as `python`
```
---
## 10. Tests

### Test Structure

The backend contains Jest-based API tests covering major application modules. Tests are run via:

```bash
npm test
# or
node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand
```

### Test Infrastructure

- **Jest** ^30.5.2 (devDependency)
- **MongoDB Memory Server** ^11.4.0 (for in-memory MongoDB during tests)
- **Supertest** ^7.3.0 (for HTTP request testing)
- **nodemon** ^3.1.14 (dev only)
- Test files located in `backend-v1/tests/` directory with subfolders per module:
  - `auth/`, `profile/`, `expense/`, `income/`, `budget/`, `goal/`, `analytics/`, `prediction/`

### Test Coverage

| Module | Test Status |
|--------|-------------|
| Authentication | ✅ Tests exist |
| Profile | ✅ Tests exist |
| Expenses | ✅ Tests exist |
| Income | ✅ Tests exist |
| Budgets | ✅ Tests exist |
| Goals | ✅ Tests exist |
| Analytics | ✅ Tests exist |
| Predictions | ✅ Tests exist |

### Test Pattern

Tests typically follow this pattern:
1. Setup test data (users, records)
2. Call API endpoints via supertest
3. Assert response status and shape (`success: true/false`, `message`, `data`)
4. Test validation errors, auth errors, not-found errors
5. Test edge cases (insufficient data, invalid OTP, duplicate budgets, etc.)

**NOT FOUND**: Specific test file contents were not fully readable via the file tool, but the test infrastructure and coverage are confirmed from `package.json` and codebase structure.
```
---
## 9. Modules

### Dashboard Module

- **Purpose**: Overall financial overview
- **KPIs**: Income, Expenses, Net savings, Savings rate, Transactions
- **Charts**: Monthly cash flow, Financial health card, Budget overview, Quick insights, Recent transactions
- **Key formulas**: `savingsRateOf()`, `calculateFinancialHealth()`, `buildCombinedSeries()`
- **Data source**: `useAnalytics` hook — fetches raw records once, derives all shapes locally

### Income Module

- **Purpose**: Track income sources
- **KPIs**: Filtered income, This month, Avg record, Top category
- **Features**: Add/edit income records, filtering by category/date/sort, pagination
- **Data source**: `useIncome` hook — `GET /api/income` with filters
- **Key calculations**: `sumAmount()`, `groupByCategory()`, `summary.topCategory`

### Expenses Module

- **Purpose**: Track and categorize expenses
- **KPIs**: Filtered spending, This month, Avg transaction, Top category
- **Features**: Add/edit expense with description/category/date, delete all (irreversible), category-based budget tracking, filtering/search/pagination
- **Data source**: `useExpenses` hook — `GET /api/expenses` with filters
- **Key calculations**: `sumAmount()`, `groupByCategory()`, `calculateBudgetSpent()`

### Budgets Module

- **Purpose**: Monitor spending limits
- **KPIs**: Total budgeted, Total spent, Total remaining, Utilization %
- **Features**: Create budgets per category per month/year, period selector (month/year), utilization progress bars, warning at 80%, exceeded at 100%, unique index prevents duplicate budgets
- **Data source**: `useBudgets` hook — `GET /api/budgets` + local `calculateBudgetSpent()`
- **Budget spent calculation**: Filters expenses by category + month/year, sums amounts

### Analytics Module

- **Purpose**: Analyze financial behavior
- **KPIs**: Income, Expenses, Savings, Savings rate, Average monthly spending
- **Charts**: Trend (monthly income/expenses/savings), Category donut, Income/Expenses bar, Savings line
- **Comparison metrics**: Previous period percent change (MoM)
- **Period selector**: Last 3/6/12 months (configurable via `ANALYTICS_PERIODS`)
- **Data source**: `useAnalytics` hook — API totals + local derivations

### Predictions Module

- **Purpose**: ML-assisted forecasts and anomaly detection
- **KPIs**: Next month estimate, Relative holdout score (fitScore), Trend direction, Latest saved estimate, Anomaly count
- **Prediction pipeline**:
  1. User selects history window (3/6/12 months) via `historyMonths` state
  2. User selects forecast horizon (1/3/6/9/12 months) via `horizon` state
  3. `generate()` function triggers prediction generation
  4. Python ML model (`predict.py`) receives monthly expense totals
  5. Results stored via `POST /api/predictions`
  6. `fitScore` calculated as normalized MAE on holdout period
- **Anomaly detection** (rule-based, no Python model):
  - Rule 1: Single expense > 2.5x average of its own category
  - Rule 2: Month's spending > 2.5x recent monthly average (min 3 months history)
- **Charts**: `PredictionChart` — historical + forecast; Anomaly list
- **Data source**: `usePredictions` hook — `GET /api/predictions` + local forecasting
- **Requirements**: Minimum 3 months of expense history; Python service must be available (30s timeout)

### Quick Insights Module

- **Purpose**: Rule-based financial observations
- **Insight types**: savings-rate, spending-momentum, category-concentration, category-concentration-top3, income-dependency, budget-breaches, budget-warnings, goal-progress, goal-deadline, anomaly, risk-summary
- **Anomaly rules** (from `detectExpenseAnomalies()`):
  1. Outlier transaction: Expense > 2.5x average of siblings in same category (min 3 transactions)
  2. Spending spike: Month's total > 2.5x recent monthly average (min 3 completed months)
- **Risk assessment** (from `assessFinancialRisk()`):
  - High: income <= 0 & expenses > 0, or savings rate < 10%, or >= 2 budget breaches + overage > 15% expenses
  - Medium: savings rate < 20% (but > 10%)
  - Low: savings rate >= 20%, no budget breaches

### Goals Module

- **Purpose**: Track financial targets
- **KPIs**: Total target, Saved, Progress %, Still needed, At-risk count
- **Goal math** (from `calculateGoalTotals()`):
  - `progressAmount`: Sum of `min(saved, target)` for each goal
  - `progress`: `min((progressAmount / target) * 100, 100).toFixed(1)`
  - `remaining`: Sum of `max(target - saved, 0)` for each goal
- **Status rules**: `completed` (curr >= target), `overdue` (deadline passed), `at-risk` (<30 days & <50%), `in-progress`
- **Features**: Create/edit/save goals, progress tracking, add progress (`goalService.addProgress(id, amount)`), delete goals
- **Data source**: `useGoals` hook — `GET /api/goals` + local `calculateGoalTotals()`

### Profile Module

- **Purpose**: Manage account and preferences
- **Features**: Update name, currency (INR/USD/CAD/EUR/GBP enum), preferences, password reset via OTP
- **Currency guard**: 409 error if attempting currency change after financial records exist
- **Data source**: `useProfile` hook — `GET /api/profile`
- **Components**: `ProfileForm`, `PreferencesForm`, `ErrorState`, `Toast`
```
---
## 8. Auth

### JWT Authentication

- **Scheme**: `Authorization: Bearer <JWT>`
- **Secret**: `JWT_SECRET` (from `.env`)
- **Expiry**: 7 days (`expiresIn: "7d"`)
- **Payload**: `{ id: user._id }`
- **Verification**: `jwt.verify(token, process.env.JWT_SECRET)`

### Token Flow

1. **Register/Login** → returns JWT token + user basic info
2. **Token stored** in browser `localStorage` (key: `finsight.token`, from `src/constants/app.js` `STORAGE_KEYS`)
3. **API calls** — `api.js` interceptor automatically attaches `Authorization: Bearer <token>`
4. **`protect` middleware** verifies token, attaches `req.user`, or returns 401
5. **401 response** triggers `UNAUTHORIZED_EVENT` broadcast → `AuthContext` ends session

### Password Reset OTP Flow

1. **`POST /api/auth/forgot-password`** — sends 6-digit OTP to email (always returns same message to prevent email enumeration)
   - OTP: `crypto.randomInt(100000, 1000000).toString()` — 6 digits
   - Hashed with bcrypt (10 rounds) before storage
   - Expires after **90 seconds**
   - Previous OTP requests deleted before creating new one
   - OTP stored in `PasswordReset` collection (separate model, not shown in main schemas)

2. **`POST /api/auth/verify-otp`** — verifies OTP
   - Max **5 attempts** before OTP invalidated
   - On 5th failed attempt: OTP deleted, `429` response
   - On success: generates secure `resetToken` (32 random bytes, hex-encoded, sha256 hashed)
   - Reset token valid for **10 minutes**
   - Prevents OTP reuse (`verified` flag)

3. **`POST /api/auth/reset-password`** — sets new password
   - Uses `resetToken` from verify-otp step
   - Hashes new password with bcrypt (10 rounds)
   - Deletes `PasswordReset` record after use

### Rate Limiting

- Auth endpoints: **20 requests per 15 minutes per IP** (`express-rate-limit`)
- Standard headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`
- Global rate limiter also configured in `app.js`

### CORS Configuration

- Allowed origins: `https://fin-sight-blue-theta.vercel.app`, `http://localhost:5173`, `process.env.FRONTEND_URL`
- Credentials: `withCredentials: true`
- Methods: `GET, POST, PUT, DELETE, OPTIONS`

### Input Validation

- All body/query params validated via `express-validator`
- Validation errors → `400` with structured `errors` array
- Duplicate field detection via MongoDB `error.code 11000`
- MongoDB ObjectId validation via `param('id').isMongoId()`
```
---
## 7. Database Schema

### User Model (`backend-v1/models/User.js`)

| Field | Type | Requirements | Notes |
|-------|------|--------------|-------|
| `_id` | ObjectId | Auto-generated | |
| `name` | String | `maxlength: 100`, `trim: true` | |
| `email` | String | **required**, **unique**, `lowercase`, `trim: true` | Normalized to lowercase |
| `password` | String | **required**, `minlength: 8`, `select: true` (excluded from some queries) | Hashed with bcrypt (10 rounds) |
| `currency` | String | default: `"INR"`, enum: `[INR, USD, CAD, EUR, GBP]` | Cannot change after financial records exist |
| `preferences` | Mixed | default: `{}` | Free-form object |
| `timestamps` | — | `createdAt`, `updatedAt` | Auto by Mongoose |

Indexes: `{ email: 1 }` (unique), ensures lowercase + trim normalization.

---

### Expense Model (`backend-v1/models/Expense.js`)

| Field | Type | Requirements | Notes |
|-------|------|--------------|-------|
| `_id` | ObjectId | Auto-generated | |
| `user` | ObjectId | `ref: "User"`, **required** | Foreign key to User |
| `amount` | Number | **required**, `min: 0.01` | |
| `category` | String | **required**, `trim: true` | Must be from EXPENSE_CATEGORIES or "Other" |
| `description` | String | `maxlength: 500`, `trim: true` | Optional |
| `notes` | String | `maxlength: 1000`, default: `""` | Optional |
| `date` | Date | **required**, default: `Date.now` | |

Indexes: `{ user: 1, date: -1 }`, `{ user: 1, category: 1 }`, `{ user: 1, date: -1, category: 1 }`, text index on `description` + `notes`.

---

### Income Model (`backend-v1/models/Income.js`)

| Field | Type | Requirements | Notes |
|-------|------|--------------|-------|
| `_id` | ObjectId | Auto-generated | |
| `user` | ObjectId | `ref: "User"`, **required** | Foreign key to User |
| `amount` | Number | **required**, `min: 0.01` | |
| `category` | String | **required**, `trim: true` | Must be from INCOME_CATEGORIES or "Other" |
| `description` | String | `maxlength: 500`, `trim: true` | Optional |
| `date` | Date | **required**, default: `Date.now` | |

Indexes: `{ user: 1, date: -1 }`, `{ user: 1, category: 1 }`, `{ user: 1, date: -1, category: 1 }`, text index on `description` + `category`.

---

### Budget Model (`backend-v1/models/Budget.js`)

| Field | Type | Requirements | Notes |
|-------|------|--------------|-------|
| `_id` | ObjectId | Auto-generated | |
| `user` | ObjectId | `ref: "User"`, **required** | Foreign key to User |
| `category` | String | **required**, `trim: true` | |
| `amount` | Number | **required**, `min: 0` | |
| `month` | Number | **required**, `min: 1`, `max: 12` | |
| `year` | Number | **required**, `min: 2000` | |

Indexes: `{ user: 1, year: -1, month: -1 }` (for latest-period queries), compound unique index: `{ user: 1, category: 1, year: 1, month: 1 }` — **duplicates will fail** (business rule: one budget per user/category/month/year).

---

### Goal Model (`backend-v1/models/Goal.js`)

| Field | Type | Requirements | Notes |
|-------|------|--------------|-------|
| `_id` | ObjectId | Auto-generated | |
| `user` | ObjectId | `ref: "User"`, **required** | Foreign key to User |
| `name` | String | **required**, `maxlength: 100`, `trim: true` | |
| `category` | String | `trim: true`, `maxlength: 100`, default: `"Savings"` | |
| `targetAmount` | Number | **required**, `min: 0` | |
| `currentAmount` | Number | default: `0`, `min: 0` | Tracks progress toward target |
| `targetDate` | Date | **required** | Deadline for goal |
| `description` | String | `trim: true`, `maxlength: 500` | Optional |

Indexes: `{ user: 1, targetDate: 1 }`.

---

### Prediction Model (`backend-v1/models/Prediction.js`)

| Field | Type | Requirements | Notes |
|-------|------|--------------|-------|
| `_id` | ObjectId | Auto-generated | |
| `user` | ObjectId | `ref: "User"`, **required** | Foreign key to User |
| `predictionType` | String | **required**, enum: `[expense_forecast, monthly_savings, category_spending]` | Type of prediction |
| `predictedAmount` | Number | **required**, `min: 0` | The forecasted value |
| `period` | String | **required**, `trim: true` | e.g., "Dec 26" |
| `confidence` | Number | `min: 0`, `max: 100` | Optional confidence score |
| `model` | String | `trim: true` | Model name used (e.g., "scikit-learn LinearRegression") |
| `metadata` | Mixed | default: `{}` | Additional model metadata |
| `timestamps` | — | `createdAt`, `updatedAt` | Auto by Mongoose |

Indexes: `{ user: 1, createdAt: -1 }`, `{ user: 1, predictionType: 1, createdAt: -1 }` (for history listing sorted by recency).
```
```