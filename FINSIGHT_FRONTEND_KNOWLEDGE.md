# FinSight Frontend Knowledge Base

## Project Overview

**FinSight** is a personal finance management system with a React Vite frontend that tracks income, expenses, budgets, and financial goals, with machine-learning-assisted forecasts and explainable rule-based insights.

**Tech Stack:**
- React.js + Vite
- Tailwind CSS
- Recharts (for charts)
- Lucide React (for icons)
- Axios (for API calls)
- React Router (for navigation)
- Sonner (toast notifications)
- React Hot Toast

## Application Routes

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














## Page-Wise API Endpoint Mapping

### Dashboard (`/app/dashboard`)
- **Data fetch**: `GET /api/analytics/dashboard` (optional startDate/endDate)
- **Raw records fetched**: `GET /api/expenses`, `GET /api/income`, `GET /api/budgets`, `GET /api/goals`
- **Local calculations**: All KPIs, charts, and insights derived locally using `utils/calculations.js` and `utils/insights.js`
- **Period change**: Re-computes instantly without new API calls

### Analytics (`/app/analytics`)
- **Data fetch**: `GET /api/analytics/dashboard` + `GET /api/analytics/spending` + `GET /api/analytics/savings`
- **Query params**: `startDate`, `endDate` (ISO 8601)
- **Comparison data**: Derived from previous month using `percentChange()` locally

### Budgets (`/app/budgets`)
- **Data fetch**: `GET /api/budgets` with query params `month`, `year`, `search`, `page`, `limit`
- **Budget creation**: `POST /api/budgets` with body `{ category, amount, month, year }`
- **Budget update**: `PUT /api/budgets/:id` with optional fields
- **Budget delete**: `DELETE /api/budgets/:id`
- **Period filter**: `period.month` and `period.year` state controls `GET /api/budgets?month=&year=` filters

### Income (`/app/income`)
- **Data fetch**: `GET /api/income` with query params: `category`, `startDate`/`endDate`, `search`, `page`, `limit`, `sort`
- **Creation**: `POST /api/income` with body `{ amount, category, description, date }`
- **Update**: `PUT /api/income/:id` (all fields optional)
- **Delete**: `DELETE /api/income/:id`
- **Filters**: `search` term, `source` category filter, `dateFrom`/`dateTo` range, `sort` (newest/oldest/highest/lowest)
- **Pagination**: `setPage`; on filter change, page resets to 1

### Expenses (`/app/expenses`)
- **Data fetch**: `GET /api/expenses` with same query params as income
- **Creation**: `POST /api/expenses` with body `{ amount, category, description, notes, date }`
- **Update**: `PUT /api/expenses/:id` (all fields optional)
- **Delete single**: `DELETE /api/expenses/:id` - immediate UI removal then re-fetch
- **Delete all**: `DELETE /api/expenses` - irreversible, confirm dialog
- **Filters**: `category` (default "all"), `search`, `dateFrom`/`dateTo`, `sort`
- **Pagination**: `setPage`; resets to page 1 on filter change

### Goals (`/app/goals`)
- **Data fetch**: `GET /api/goals` with query params `search`, `page`, `limit`
- **Status rules**: `completed` (curr >= target), `overdue` (deadline passed), `at-risk` (<30 days & <50%), `in-progress`
- **Creation**: `POST /api/goals` with body `{ name, targetAmount, targetDate, category, currentAmount, description }`
- **Update**: `PUT /api/goals/:id` (all fields optional)
- **Add progress**: `goalService.addProgress(id, amount)` adds to currentAmount
- **Delete**: `DELETE /api/goals/:id`

### Predictions (`/app/predictions`)
- **Data fetch**: `GET /api/expenses`, `GET /api/incomes`, `GET /api/predictions` (paginated), `GET /api/predictions/latest`
- **Generation**: `POST /api/predictions` with body `{ historyMonths, horizon }` - triggers Python ML (30s timeout, requires min 3 months data)
- **UI states**: Loading skeletons, insufficient data banner, generating button, anomaly list, prediction detail modal, model info

### Profile (`/app/profile`)
- **Data fetch**: `GET /api/profile` - returns `{ _id, email, name, currency, preferences, createdAt, updatedAt }`
- **Update profile**: `PUT /api/profile` with optional `{ name, currency, preferences }` - 409 if currency change after records exist
- **Password reset**: OTP flow via `POST /api/auth/forgot-password` → `POST /api/auth/verify-otp` → `POST /api/auth/reset-password`
- **Currency**: INR/USD/CAD/EUR/GBP enum
## KPI Formula Reference

### Core Financial Calculations

```
savingsRate = (income - expenses) / income * 100

healthScore = 
  savingsBehavior (max 45):
    rate >= 30 → 45
    rate >= 20 → 36

## Page-Wise API Endpoint Mapping Table

| Page | Data Fetch | Creation | Update | Delete | Key Filters | Pagination |
|------|-----------|----------|--------|--------|-------------|------------|
| **Dashboard** | `GET /api/analytics/dashboard` (opt. start/endDate) | N/A | N/A | N/A | `months` [3/6/12] | Instant local recompute |
| **Analytics** | `GET /api/analytics/{dashboard,spending,savings}` | N/A | N/A | N/A | `startDate`/`endDate` ISO | Comparison derived locally |
| **Budgets** | `GET /api/budgets?month=&year=` | `POST /api/budgets` {category,amount,month,year} | `PUT /api/budgets/:id` | `DELETE /api/budgets/:id` | `period.month`, `period.year` | `page`, `limit` (default 20) |
| **Income** | `GET /api/income?cat=&startDate=&endDate=&search=&page=&limit=&sort=` | `POST /api/income` {amount,category,description,date} | `PUT /api/income/:id` | `DELETE /api/income/:id` | `search`, `source`, `dateFrom`/`dateTo`, `sort` | `page` resets on filter change |
| **Expenses** | `GET /api/expenses?cat=&search=&startDate=&endDate=&sort=&page=&limit=` | `POST /api/expenses` {amount,category,description,notes,date} | `PUT /api/expenses/:id` | `DELETE /api/expenses/:id` (single)<br>`DELETE /api/expenses` (all) | `category` (default "all"), `search`, `dateFrom`/`dateTo`, `sort` | `page` resets on filter change |
| **Goals** | `GET /api/goals?search=&page=&limit=` | `POST /api/goals` {name,targetAmount,targetDate,category,currentAmount,description} | `PUT /api/goals/:id` | `DELETE /api/goals/:id` | `search` | `page`, `limit` (default 20) |
| **Predictions** | `GET /api/predictions`, `GET /api/predictions/latest` | `POST /api/predictions` {historyMonths,horizon} | N/A | N/A | `historyMonths` [3/6/12], `horizon` [1-12] | History pagination, saved predictions paginated |
| **Profile** | `GET /api/profile` | N/A | `PUT /api/profile` {name,currency,preferences} | N/A | N/A | N/A |
    rate >= 10 → 24
    rate >= 0 → 12

## User Interactions (Filters, Date Ranges, CRUD, Pagination)

### Filter Interactions
- **Date range**: `dateFrom`/`dateTo` ISO 8601 strings; controls `getRollingRange()` and `getComparableMonthRanges()` for month-over-month comparison
- **Category filter**: Exact match on `category` field; default "all" for expenses/income
- **Search term**: Filters `description`, `category`, `notes`, `amount` fields
- **Period selector**: Dashboard/Analytics use `months` state [3/6/12]; changes recompute instantly
- **Budget period**: `period.month` (1-12) and `period.year` control `GET /api/budgets?month=&year=` query params
- **Sort**: `newest`/`oldest`/`highest`/`lowest` enum; default: newest for income/expenses

### CRUD Operations
- **Create**: Form modal → `mutate(() → service.createX(values))` → `toast.success` → close modal → refetch
- **Update**: Edit form → `mutate(() → service.updateX(id, values))` → `toast.success` → close modal → refetch
- **Delete single**: `ConfirmDialog` → immediate `setRecords(filter)` removal → `mutate(() → service.deleteX(id))` → `toast.success`

## Detailed UI States

### Loading States
- **Hook-level**: Each hook `loading` state true until API resolves
- **Section-specific**: Skeletons in KPI grids, chart containers, table skeleton rows
- **Predictions**: Generate button shows spinner when `generating=true`

### Empty States
- **Budgets**: "No budgets for this period" with "Create budget" CTA
- **Goals**: "Nothing on your goal list yet" with "Create goal" CTA; shows counts
- **Expenses**: "No expenses for this period" with budget creation suggestion
- **Predictions**: "Insufficient data" banner (<3 months history); "No saved prediction yet"
- **Profile**: No traditional empty state

### Error States
- **Hook-level**: Specific messages per hook (e.g., "Unable to load your expenses right now.")
- **Form-level**: `formError` in modal shows `role="alert"` banner
- **API errors**: 400 validation, 401 auth, 422 insufficient data, 503 ML timeout
- **Global**: `ErrorState` component with `onRetry` → `refresh` hook call
- **Delete all**: `ConfirmDialog` with irreversible warning → `deleteAllExpenses()` or `deleteGoal(id)`

### Pagination
- **Default**: 20 items per page
- **Page state**: `setPage`; on filter change, page resets to 1
- **Query params**: `page` and `limit` passed to API; response includes `pagination` object
- **Key behavior**: Income/Expenses `queryKey` includes all filters + page/limit; resets on filter change
  
  + budgetDiscipline (max 30):
    healthyBudgets / totalBudgets * 30
  
  + goalMomentum (max 15):
    min(saved/target, 1) * 15

  + cap at 100, floor at 0

  Label:
    >= 75 → "Excellent"
    >= 60 → "Healthy"
    >= 40 → "Needs Attention"
    < 40 → "At Risk"
```

### Percentage Change
```
percentChange(current, previous) = ((current - previous) / previous) * 100
Returns null if previous <= 0
```

### Budget Utilization
```
percentage = (spent / amount) * 100
isOverBudget = spent > amount
isWarning = percentage >= 80 && percentage <= 100
remaining = amount - spent (min 0)
```

### Goal Progress
```
progressAmount = sum(min(goal.currentAmount, goal.targetAmount) for all goals)
progress = min((progressAmount / totalTarget) * 100, 100).toFixed(1)
remaining = sum(max(goal.targetAmount - goal.currentAmount, 0) for all goals)
```

## Quick Reference: Page-KPI Mapping

| Page | Primary KPIs | Key Charts | Main Formulas |
|------|-------------|------------|---------------|
| Dashboard | Income, Expenses, Net savings, Savings rate, Transactions | Monthly cash flow, Health card, Budget overview, Quick insights | `savingsRateOf()`, `calculateFinancialHealth()`, `buildCombinedSeries()` |
| Analytics | Income, Expenses, Savings, Avg monthly spending | Trend, Category donut, Income/Expenses bar, Savings line | `percentChange()`, `buildMonthlySeries()`, `groupByCategory()` |
| Budgets | Total budgeted, Spent, Remaining, Utilization % | Budget cards with progress bars | `calculateBudgetSpent()`, `withBudgetProgress()`, `calculateBudgetTotals()` |
| Goals | Total target, Saved, Progress %, Still needed, At-risk count | Goal cards with progress bars | `calculateGoalTotals()`, progress/min calculations |
| Income | Filtered income, This month, Avg record, Top category | (Table + summary cards) | `sumAmount()`, `groupByCategory()`, `summary.topCategory` |
| Expenses | Filtered spending, This month, Avg transaction, Top category | (Table + summary cards) | `sumAmount()`, `groupByCategory()`, `summary.topCategory` |
| Predictions | Next month estimate, Holdout score, Trend direction, Latest estimate | Prediction chart, Anomaly list | `buildForecastChartSeries()`, `buildMonthlySeries()`, anomaly rules |
| Profile | (No KPIs - account management) | - | - |
## Chart Components

### Recharts Charts Used:

| Chart | Data Format | Description |
|-------|-------------|-------------|
| `TrendChart` | `{key, date, label, income, expenses, savings}[]` (from `buildCombinedSeries`) | Line/area chart of monthly income/expenses/savings |
| `CategoryChart` | `{category, amount, count, percentage}[]` (from `groupByCategory`) | Donut chart of spending by category |
| `IncomeExpenseChart` | `{label, income, expenses}[]` (from `series` or `buildMonthlySeries`) | Bar chart comparing income vs expenses per month |
| `SavingsChart` | Same format as CategoryChart but for savings series | Line/area chart of savings over time |
| `PredictionChart` | Mixed historical + forecast series (from `buildForecastChartSeries`) | Historical expenses + projected future spending |

**Chart responsive behavior:**
- All charts responsive to container width
- Default colors from Tailwind CSS variables (`--success`, `--warning`, `--primary`, etc.)
- Tooltips with `formatCurrency` formatting
## Hooks Summary

| Hook | Returns | Primary Data Source |
|------|---------|---------------------|
| `useAnalytics` | {loading, error, refresh, summary, series, categoryBreakdown, comparison, health, budgets, quickInsights, expenses, incomes} | API `/api/analytics` + local calculations |
| `useBudgets` | {budgets, period, setPeriod, loading, saving, error, refresh, createBudget, updateBudget, deleteBudget, setPeriod} | API `/api/budgets` + local `calculateBudgetSpent()` |
| `useIncome` | {incomes, filters, setFilters, resetFilters, pagination, setPage, loading, saving, error, refresh, createIncome, updateIncome, deleteIncome, summary} | API `/api/income` |
| `useExpenses` | {expenses, filters, setFilters, resetFilters, pagination, setPage, loading, saving, error, refresh, createExpense, updateExpense, deleteExpense, deleteAllExpenses, summary} | API `/api/expenses` |
| `useGoals` | {goals, loading, saving, error, refresh, createGoal, updateGoal, deleteGoal, addProgress, summary} | API `/api/goals` |
| `usePredictions` | {historyMonths, setHistoryMonths, horizon, setHorizon, forecast, chartSeries, fitScore, fitScoreMethod, evaluation, anomalyModel, anomalyGranularity, anomalyMinimumMonths, trend, insufficientData, generating, generate, history, latest, loading, error, refresh, anomalies, anomalyCount} | API `/api/predictions` + local forecasting |
| `useAuth` | {user, loading, login, logout, refresh} | JWT auth / API auth |
| `useProfile` | {profile, saving, error, save, refresh} | API `/api/profile` |
### `src/utils/insights.js`

**Explainable Rule-Based Insights:**

| Insight Type | Formula/Logic | Trigger |
|-------------|--------------|---------|
| `savings-rate` | `savingsRateOf(totalIncome, totalExpenses)` | Always shown if income > 0 |
| `spending-momentum` | `percentChange(currentMonth, previousMonth)` | Always shown if change calculated |
| `category-concentration` | Leading category >= 30% of spending | When one category dominates |
| `category-concentration-top3` | Top 3 categories >= 75% of spending | When highly concentrated |
| `income-dependency` | All income in one category | Single income category detected |
| `budget-breaches` | Budgets where spent > amount | Any breached budgets |
| `budget-warnings` | Budgets at 80-100% of limit | Near-limit budgets |
| `goal-progress` | `calculateGoalTotals().progress` | Goals with targets |
| `goal-deadline` | Goals with deadline <= 60 days | Upcoming goal deadlines |
| `anomaly` | `detectExpenseAnomalies()` results | Anomaly detection rules |
| `risk-summary` | `assessFinancialRisk()` result | Risk level != "low" |

**Anomaly Detection Rules (from `detectExpenseAnomalies()`):**
1. **Outlier transaction**: Expense > 2.5x average of siblings in same category (min 3 transactions in category)
2. **Spending spike**: Month's total > 2.5x recent monthly average (min 3 completed months history)

**Risk Assessment (from `assessFinancialRisk()`):**
- High risk: income <= 0 with expenses > 0, or savings rate < 10%, or >= 2 budget breaches + overage > 15% of expenses
- Medium risk: savings rate < 20% (but > 10%)
- Low risk: savings rate >= 20%, no budget breaches
## Core Utilities & Calculations

### `src/utils/calculations.js`

**Financial Mathematics (pure functions, no React, no network calls):**

| Function | Formula/Logic | Used By |
|----------|--------------|---------|
| `sumAmount(items)` | `reduce((total, item) => total + (Number(item?.amount) || 0), 0)` | All KPI summaries |
| `sumBy(items, key)` | `reduce((total, item) => total + (Number(item?.[key]) || 0), 0)` | Goal totals, budget totals |
| `average(values)` | `reduce + divide by count` | Risk assessment, anomaly detection |
| `percentChange(current, previous)` | `((current - previous) / previous) * 100` | Analytics comparison, spending momentum |
| `savingsRateOf(income, expenses)` | `(income - expenses) / income * 100` | Savings rate KPI, financial health |
| `getRollingRange(months, reference)` | Returns `{startDate, endDate}` for last N months | Period filtering |
| `getComparableMonthRanges(reference)` | Returns `{current, previous}` date ranges for comparison | Month-over-month comparisons |
| `filterByRange(items, startDate, endDate)` | Filters items within date range | Budget spent, goal progress |
| `buildMonthlySeries(items, months, reference)` | Map items to monthly buckets with amounts | Trend charts, savings charts |
| `buildCombinedSeries(expenses, incomes, months, reference)` | Combined monthly: {label, date, income, expenses, savings} | Dashboard cash flow chart |
| `groupByCategory(items)` | Group items by category, sort by amount desc, calculate percentages | Category donut charts, top category KPI |
| `topCategory(items)` | `groupByCategory(items)[0]` | Income/expense KPI top category |
| `calculateBudgetSpent(budget, expenses)` | Filter expenses by category + month/year, sum amounts | Budget utilization |
| `withBudgetProgress(budgets, expenses)` | Map budgets with spent/remaining/percentage/isOverBudget/isWarning | Budget page KPIs and progress bars |
| `calculateBudgetTotals(budgets)` | {totalBudgeted, totalSpent, totalRemaining, utilization%} | Budget page overview |
| `calculateGoalTotals(goals)` | {target, saved, progressAmount, remaining, progress%} | Goals page KPIs |
| `calculateFinancialHealth({income, expenses, budgets, goals, transactionCount})` | **Score 0-100** based on: savings behavior (max 45), budget discipline (max 30), goal momentum (max 15) | Dashboard health card |
| `buildTransactionFeed(expenses, incomes, limit)` | Combined sorted feed of latest transactions | Dashboard recent transactions |
### 8. Profile (`/app/profile`)

**Features:**
- Update profile name and contact information
- Set preferences (currency, theme)
- Password reset via OTP
- Account security information

**Data Source:** `useProfile` hook. Profile data from API. Preferences saved via `savePreferences()` action.

**Components Used:**
- `ProfileForm` - profile editing (name, email)
- `PreferencesForm` - preferences editing (currency: INR, USD, CAD, EUR, GBP; theme)
- `ErrorState` - error display
- `Toast` - success/error notifications
### 7. Predictions (`/app/predictions`)

**KPIs:**

| KPI | Formula | Description |
|-----|---------|-------------|
| **Next month estimate** | `forecast[0].amount` | Predicted expense for next month |
| **Relative holdout score** | `fitScore`% | Normalized rolling holdout MAE (Mean Absolute Error), lower is better |
| **Trend direction** | `trend` | "Rising", "Falling", or "Stable" based on expense trajectory |
| **Latest saved estimate** | `latest.predictedAmount` | Most recently saved forecast value |
| **Anomaly count** | `anomalyCount` | Number of months flagged as unusual spending |

**Prediction pipeline:**
1. User selects history window (3/6/12 months) via `historyMonths` state
2. User selects forecast horizon (1/3/6/9/12 months) via `horizon` state
3. `generate()` function triggers prediction generation
4. Uses Python model OR client-side forecasting (`buildForecastChartSeries`, `buildMonthlySeries` from `utils/calculations.js`)
5. Results stored via POST `/api/predictions`
6. `fitScore` calculated as normalized MAE on holdout period

**Charts:**
- `PredictionChart`: Historical monthly expenses + forecast projection
- Anomaly section: List of months flagged as unusual spending

**Anomaly detection (rule-based, no Python model):**
- **Rule 1**: Single expense > 2.5x average of its own category
- **Rule 2**: Month's spending > 2.5x recent monthly average (min 3 completed months history)

**Data Source:** `usePredictions` hook. History and forecast data from API/predictions service. Anomalies computed locally using `detectExpenseAnomalies()` from `utils/insights.js`. Model metadata (fitScore, method, samples) from saved prediction evaluation.

**Components Used:**
- `PredictionChart` - historical + forecast chart
- `ModelInfo` - model metadata display
- `PredictionHistory` - saved predictions list
- `MetricCard` - KPI summary cards
- `AnimatePresence` - prediction detail dialog
### 6. Expenses (`/app/expenses`)

**KPIs:**

| KPI | Formula | Description |
|-----|---------|-------------|
| **Filtered spending** | `summary.total` | Total expenses matching current filters |
| **This month** | `summary.thisMonth` | Expenses recorded this calendar month |
| **Average transaction** | `summary.average` | Average expense per transaction |
| **Top category** | `summary.topCategory.category` | Most common expense category |

**Features:**
- Add/edit expense records with description, amount, category, date
- Delete all expenses functionality
- Filtering by category, date range, search term
- Pagination support
- Category-based budget tracking

**Data Source:** `useExpenses` hook. Expenses fetched from API with filters. Summary computed locally. `summary.topCategory` from `groupByCategory()` in `utils/calculations.js`. `calculateBudgetSpent()` used for budget tracking.

**Components Used:**
- `ExpenseFilters` - filter component
- `ExpenseForm` - add/edit form
- `ExpenseTable` - table display with pagination
- `MetricCard` - KPI summary cards
- `ConfirmDialog` - delete confirmation (including "delete all")
- `BudgetSummary` - budget utilization summary
### 5. Income (`/app/income`)

**KPIs:**

| KPI | Formula | Description |
|-----|---------|-------------|
| **Filtered income** | `summary.total` | Total income matching current filters |
| **This month** | `summary.thisMonth` | Income recorded this calendar month |
| **Average record** | `summary.average` | Average income per record |
| **Top category** | `summary.topCategory.category` | Most common income source category |

**Features:**
- Add/edit income records with description, amount, category, date
- Filtering by category, date range, search term
- Pagination support
- Income table with edit/delete per record

**Data Source:** `useIncome` hook. Incomes fetched from API with filters. Summary computed locally. `summary.topCategory` derived from `groupByCategory()` in `utils/calculations.js`.

**Components Used:**
- `IncomeFilters` - filter component
- `IncomeForm` - add/edit form
- `IncomeTable` - table display with pagination
- `MetricCard` - KPI summary cards
- `Pagination` - page navigation
### 4. Goals (`/app/goals`)

**KPIs:**

| KPI | Formula | Description |
|-----|---------|-------------|
| **Total target** | `summary.totalTarget` | Sum of all goal target amounts |
| **Saved so far** | `summary.totalSaved` | Sum of all current amounts saved |
| **Progress** | `summary.progress`% | `(saved / target) * 100`, capped at 100% |
| **Still needed** | `summary.totalRemaining` | Sum of (target - saved) for all goals |
| **Needs attention** | `summary.atRisk.length` | Count of overdue or approaching-deadline goals |

**Goal math (from `calculateGoalTotals()`):**
- `progressAmount`: Sum of `min(saved, target)` for each goal
- `progress`: `Math.min((progressAmount / target) * 100, 100).toFixed(1)`
- `remaining`: Sum of `max(target - saved, 0)` for each goal

**Features:**
- Create/edit/save goals with target amount and deadline
- Progress tracking with visual indicators
- At-risk goals (overdue or within 60 days of deadline)
- Goal pacing insights

**Data Source:** `useGoals` hook. Goals stored with `targetAmount`, `currentAmount`, `targetDate/deadline`. Summary computed locally using `calculateGoalTotals()` from `utils/calculations.js`.

**Components Used:**
- `GoalCard` - individual goal display
- `GoalForm` - create/edit form
- `MetricCard` - KPI displays with `AnimatedNumber`
- `Modal` - goal form overlay
- `ConfirmDialog` - delete confirmation
### 3. Budgets (`/app/budgets`)

**KPIs:**

| KPI | Formula | Description |
|-----|---------|-------------|
| **Total budgeted** | `calculateBudgetTotals().totalBudgeted` | Sum of all budget amounts |
| **Total spent** | `calculateBudgetTotals().totalSpent` | Sum of all budget spent amounts |
| **Total remaining** | `calculateBudgetTotals().totalRemaining` | Sum of (budget - spent) for all budgets |
| **Utilization** | `calculateBudgetTotals().utilization`% | `(totalSpent / totalBudgeted) * 100` |

**Budget per category:**
- `spent`: Amount spent in category
- `remaining`: `amount - spent`
- `percentage`: `(spent / amount) * 100`
- `isOverBudget`: `spent > amount`
- `isWarning`: `percentage >= 80 && percentage <= 100`

**Features:**
- Create/edit/delete budgets per category per month
- Monthly period selector
- Budget utilization progress bars
- Warning at 80%, exceeded at 100%

**Data Source:** `useBudgets` hook. Budgets stored locally per month/year. Spent calculated by `calculateBudgetSpent()` which filters expenses by category and month/year using `filterByRange()` from `utils/calculations.js`.

**Components Used:**
- `BudgetCard` - individual budget display
- `BudgetForm` - create/edit form
- `BudgetSummary` - overall budget stats
- `MetricCard` - KPI displays
- `ConfirmDialog` - delete confirmation
### 2. Analytics (`/app/analytics`)

**KPIs:**

| KPI | Formula | Description |
|-----|---------|-------------|
| **Income** | `summary.totalIncome` | Total income for selected period |
| **Expenses** | `summary.totalExpenses` | Total expenses for selected period |
| **Savings** | `summary.savings` | Income - Expenses |
| **Savings rate** | `summary.savingsRate`% | Savings as percentage of income |
| **Average monthly spending** | `summary.averageMonthlyExpense` | Average spend per month |

**Period Selector:** Last 3/6/12 months (configurable via `ANALYTICS_PERIODS`)

**Charts:**
- **Trend chart**: Monthly income, expenses, and net savings over time
- **Category chart (donut)**: Spending breakdown by category with percentages
- **Income/Expenses chart**: Bar chart comparing income vs expenses per month
- **Savings chart**: Monthly savings progression

**Comparison Metrics:**
- `comparison.incomeChange`%: `(currentIncome - previousIncome) / previousIncome * 100`
- `comparison.expenseChange`%: `(currentExpenses - previousExpenses) / previousExpenses * 100`

**Data Source:** `useAnalytics` hook with `ANALYTICS_PERIODS` [3, 6, 12] month windows. Comparison data derived from previous month using `percentChange()` from `utils/calculations.js`.

**Components Used:**
- `MetricCard` with comparison details
- `TrendChart` (Recharts)
- `CategoryChart` (Recharts donut)
- `IncomeExpenseChart` (Recharts bar)
- `SavingsChart` (Recharts line)
- `StaggerContainer/Item` for animated display
## Application Routes (continued)

| Route | Path | Access |
|-------|------|--------|
| DASHBOARD | `/app/dashboard` | Authenticated |
| EXPENSES | `/app/expenses` | Authenticated |
| INCOME | `/app/income` | Authenticated |
| BUDGETS | `/app/budgets` | Authenticated |
| GOALS | `/app/goals` | Authenticated |
| ANALYTICS | `/app/analytics` | Authenticated |
| PREDICTIONS | `/app/predictions` | Authenticated |
| PROFILE | `/app/profile` | Authenticated |

## Pages & Components Documentation

### 1. Dashboard (`/app/dashboard`)

**KPIs (Key Performance Indicators):**

| KPI | Formula | Description |
|-----|---------|-------------|
| **Income** | `summary.totalIncome` | Total income for the selected period |
| **Expenses** | `summary.totalExpenses` | Total expenses for the selected period |
| **Net savings** | `summary.savings` = Income - Expenses | Net amount saved |
| **Savings rate** | `summary.savingsRate`% | Percentage of income saved |
| **Transactions** | `summary.transactionCount` | Count of income + expense transactions |

**Charts & Visualizations:**
- **Monthly cash flow chart**: Bar chart comparing income vs expenses per month
  - Income bars: `var(--success)` color
  - Expense bars: `var(--warning)` color
  - Width proportional: `(point.income / maxCashFlow) * 100%` and `(point.expenses / maxCashFlow) * 100%`
- **Financial health card**: Displays health score (0-100), label, and description
- **Budget overview**: Shows budgeted vs spent amounts
- **Quick insights**: Top 3 high-impact observations
- **Recent transactions**: Feed of latest income and expense records

**Key Formulas:**
- `savingsRateOf(income, expenses)` = `(income - expenses) / income * 100`
- `calculateFinancialHealth()`: Score out of 100 based on:
  - Savings behavior (max 45 pts): rate >= 30% = 45pts, >= 20% = 36pts, >= 10% = 24pts, >= 0% = 12pts
  - Budget discipline (max 30 pts): % of budgets within limits
  - Goal momentum (max 15 pts): progress toward goals / target * 15
  - Final score capped, with labels: Excellent (75+), Healthy (60-74), Needs Attention (40-59), At Risk (<40)

**Data Source:** `useAnalytics` hook fetches raw records once and derives all shapes locally using `utils/calculations.js`. Period changes re-compute instantly without API calls.

**Components Used:**
- `MetricCard` - KPI display cards
- `FinancialHealthCard` - Health score display
- `BudgetOverview` - Budget summary
- `QuickInsights` - Top 3 insights
- `QuickActions` - Quick navigation actions
- `RecentTransactions` - Latest transactions feed
- `MetricCard` with `AnimatedNumber` - animated number counters