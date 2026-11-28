/*
 * insights
 * --------
 * Local intelligence layer.
 *
 * Financial insights and transaction-level anomaly flags are derived here
 * from the user's records using explicit, explainable rules. The Python model
 * forecast remains on the Predictions page and analyzes monthly totals.
 */

import { RISK_THRESHOLDS } from "../constants/app.js";
import { getCategoryLabel } from "../constants/categories.js";
import {
  average,
  buildMonthlySeries,
  calculateGoalTotals,
  groupByCategory,
  percentChange,
  savingsRateOf,
  sumAmount,
} from "./calculations.js";
import { formatCurrency } from "./formatCurrency.js";
import { daysUntil, parseDate } from "./formatDate.js";

const HIGH_EXPENSE_MULTIPLIER = 2.5;
const MIN_MONTHLY_RECORDS = 4;

/*
 * Anomaly detection
 *
 * Two explainable rules:
 * 1. a single expense far above the average of its own category
 * 2. a month whose spending breaks far above the user's monthly average
 */
export const detectExpenseAnomalies = (expenses = [], incomes = []) => {
  const records = (expenses || []).filter(
    (expense) => Number(expense?.amount) > 0
  );

  const anomalies = [];

  if (records.length < MIN_MONTHLY_RECORDS) {
    return anomalies;
  }

  // Rule 1: outlier transaction inside its category.
  const categories = groupByCategory(records);

  categories.forEach((group) => {
    const siblings = records.filter(
      (expense) => (expense?.category || "Other") === group.category
    );

    if (siblings.length < 3) {
      return;
    }

    const outliers = siblings
      .map((expense, index) => {
        const baseline = average(
          siblings
            .filter((_, siblingIndex) => siblingIndex !== index)
            .map((sibling) => sibling.amount)
        );
        const multiple = baseline > 0
          ? Number(expense.amount) / baseline
          : 0;

        return { expense, baseline, multiple };
      })
      .filter((candidate) => candidate.multiple >= HIGH_EXPENSE_MULTIPLIER)
      .sort((a, b) => b.multiple - a.multiple);
    const outlier = outliers[0];

    if (!outlier) {
      return;
    }

    anomalies.push({
      id: `expense-${outlier.expense.id || outlier.expense._id || outlier.expense.date}`,
      severity: outlier.multiple >= 4 ? "high" : "medium",
      title:
        outlier.expense.description ||
        `Unusual ${getCategoryLabel(group.category)} expense`,
      message: `This payment is ${outlier.multiple.toFixed(1)}x your typical ${getCategoryLabel(
        group.category
      )} transaction of ${Math.round(outlier.baseline).toLocaleString("en-IN")}.`,
      amount: Number(outlier.expense.amount),
      category: getCategoryLabel(group.category),
      date: outlier.expense.date,
    });
  });

  // Rule 2: month that spikes against the personal monthly average.
  const monthly = buildMonthlySeries(records, 6);
  const completed = monthly.slice(0, -1);

  if (completed.length >= 3) {
    const baseline = average(completed.map((month) => month.amount));
    const current = monthly[monthly.length - 1];

    if (baseline > 0 && current.amount >= baseline * HIGH_EXPENSE_MULTIPLIER) {
      anomalies.push({
        id: `month-${current.key}`,
        severity: "high",
        title: `${current.label} spending spike`,
        message: `Spending this month is already ${(current.amount / baseline).toFixed(
          1
        )}x your recent monthly average of ${Math.round(baseline).toLocaleString(
          "en-IN"
        )}.`,
        amount: Number(current.amount),
        category: "Monthly total",
      });
    }
  }

  return anomalies.sort((a, b) => {
    const left = parseDate(a.date)?.getTime() || 0;
    const right = parseDate(b.date)?.getTime() || 0;

    return right - left;
  });
};

export const getPrimaryAnomaly = (anomalies = []) => anomalies[0] || null;

/*
 * Risk assessment
 *
 * Mirrors backend/services/riskService.js thresholds (savings rate under 10%
 * is high risk, under 20% medium) and extends them with budget breaches.
 */
export const assessFinancialRisk = ({
  income = 0,
  expenses = 0,
  budgets = [],
  savingsRate,
} = {}) => {
  const incomeTotal = Number(income) || 0;
  const expenseTotal = Number(expenses) || 0;
  const rate =
    savingsRate !== undefined
      ? Number(savingsRate)
      : savingsRateOf(incomeTotal, expenseTotal);

  const savings = incomeTotal - expenseTotal;

  const exceeded = budgets.filter(
    (budget) =>
      Number(budget?.amount) > 0 &&
      (Number(budget?.spent) || 0) > Number(budget?.amount)
  ).length;

  const overage = budgets.reduce((total, budget) => {
    const limit = Number(budget?.amount) || 0;
    const spent = Number(budget?.spent) || 0;

    return limit > 0 ? total + Math.max(spent - limit, 0) : total;
  }, 0);

  const breachPressure = exceeded >= 2 || overage > expenseTotal * 0.15;

  if (incomeTotal <= 0) {
    if (expenseTotal > 0) {
      return {
        riskLevel: "high",
        savingsRate: 0,
        amount: expenseTotal,
        message:
          "Expenses are recorded but no income is recorded. Until income is entered, FinSight cannot calculate a sustainable savings position.",
      };
    }

    return {
      riskLevel: "low",
      savingsRate: 0,
      amount: null,
      message:
        "No financial activity has been recorded yet, so there is not enough data to assess risk.",
    };
  }

  if (rate < RISK_THRESHOLDS.HIGH_SAVINGS_RATE || savings < 0 || breachPressure) {
    return {
      riskLevel: "high",
      savingsRate: Number(rate.toFixed(1)),
      amount: savings < 0 ? Math.abs(savings) : exceeded > 0 ? overage : expenseTotal,
      message:
        savings < 0
          ? "Expenses are currently larger than income. Closing the gap should be the first priority."
          : breachPressure && exceeded > 0
            ? `${exceeded} budget${exceeded === 1 ? "" : "s"} already breached their limit and savings sit at ${rate.toFixed(
                1
              )}% of income.`
            : `Only ${rate.toFixed(
                1
              )}% of income is being kept, below the ${RISK_THRESHOLDS.HIGH_SAVINGS_RATE}% safety line.`,
    };
  }

  if (rate < RISK_THRESHOLDS.MEDIUM_SAVINGS_RATE) {
    return {
      riskLevel: "medium",
      savingsRate: Number(rate.toFixed(1)),
      amount: Math.max(incomeTotal * 0.1 - savings, 0),
      message: `Savings sit at ${rate.toFixed(
        1
      )}% of income. Reaching ${RISK_THRESHOLDS.MEDIUM_SAVINGS_RATE}% would move you into the low risk band.`,
    };
  }

  return {
    riskLevel: "low",
    savingsRate: Number(rate.toFixed(1)),
    amount: null,
    message: `You are keeping ${rate.toFixed(
      1
    )}% of income and spending stays inside limits.`,
  };
};

/*
 * Insight generation
 *
 * Every card carries the evidence behind it, and insight objects follow the
 * shape used by InsightCard and QuickInsights:
 * { id, type, title, message, category, value, actionLabel }
 */
export const buildInsights = ({
  expenses = [],
  incomes = [],
  budgets = [],
  goals = [],
  anomalies = [],
  risk = null,
  analytics = null,
  currentMonthExpenses = [],
  previousMonthExpenses = [],
  currentMonthIncomes = [],
} = {}) => {
  const insights = [];

  const totalExpenses =
    analytics?.totalExpenses ?? sumAmount(expenses);
  const totalIncome = analytics?.totalIncome ?? sumAmount(incomes);

  const currentTotal = sumAmount(currentMonthExpenses);
  const previousTotal = sumAmount(previousMonthExpenses);
  const change = percentChange(currentTotal, previousTotal);

  /*
   * Cash flow
   */
  if (totalIncome > 0) {
    const rate = savingsRateOf(totalIncome, totalExpenses);

    insights.push({
      id: "savings-rate",
      type: rate >= 20 ? "success" : rate >= 10 ? "info" : "warning",
      title:
        rate >= 20
          ? "Healthy savings rate"
          : rate >= 10
            ? "Savings could be stronger"
            : "Savings rate is too low",
      message: `Across the recorded period you kept ${rate.toFixed(
        1
      )}% of your income. Financial planners generally recommend at least 20%.`,
      category: "cash flow",
      value: `${rate.toFixed(1)}% of income`,
      actionLabel: "Review income vs expenses",
    });
  }

  /*
   * Spending momentum
   */
  if (change !== null) {
    insights.push({
      id: "spending-momentum",
      type: change > 10 ? "warning" : change < -5 ? "success" : "info",
      title:
        change > 10
          ? "Spending is climbing"
          : change < -5
            ? "Spending is coming down"
            : "Spending is steady",
      message: `Spending is ${Math.abs(change).toFixed(
        1
      )}% ${change >= 0 ? "higher" : "lower"} than at the same point last month, moving from ${formatCurrency(
        previousTotal
      )} to ${formatCurrency(currentTotal)}.`,
      category: "spending",
      value: `${change >= 0 ? "+" : ""}${change.toFixed(1)}%`,
      actionLabel: "Open analytics",
    });
  }

  /*
   * Category concentration
   */
  const categories = groupByCategory(currentMonthExpenses.length ? currentMonthExpenses : expenses);
  const leading = categories[0];

  if (leading && leading.percentage >= 30) {
    insights.push({
      id: "category-concentration",
      type: "info",
      title: leading.count === 1
        ? `${getCategoryLabel(leading.category)} is your largest recorded category`
        : `${getCategoryLabel(leading.category)} leads your spending`,
      message: `${getCategoryLabel(leading.category)} accounts for ${leading.percentage}% of recorded spending (${leading.count} transaction${leading.count === 1 ? "" : "s"}). ${
        leading.count === 1
          ? "With only one transaction, this may not reflect a recurring pattern."
          : "Capping this category can have a meaningful effect on your total."
      }`,
      category: "category",
      value: getCategoryLabel(leading.category),
      actionLabel: leading.count === 1 ? "Review expenses" : "Create a budget for it",
    });
  }

  const topThree = categories.slice(0, 3).reduce((sum, g) => sum + g.percentage, 0);

  if (categories.length > 3 && topThree >= 75) {
    insights.push({
      id: "category-concentration-top3",
      type: "info",
      title: "Three categories shape most of your spending",
      message: `${categories
        .slice(0, 3)
        .map((group) => getCategoryLabel(group.category))
        .join(", ")} together make up ${topThree.toFixed(
        0
      )}% of everything you spend.`,
      category: "category",
      actionLabel: "Explore categories",
    });
  }

  /*
   * Income concentration
   */
  const incomeGroups = groupByCategory(incomes);

  if (incomeGroups.length === 1 && sumAmount(incomes) > 0) {
    insights.push({
      id: "income-dependency",
      type: "warning",
      title: "Income concentrated in one category",
      message: `All recorded income is categorized as ${getCategoryLabel(
        incomeGroups[0].category
      )}. This describes category concentration, not how many employers or clients you have.`,
      category: "income",
      value: getCategoryLabel(incomeGroups[0].category),
      actionLabel: "Review income categories",
    });
  }

  /*
   * Budget behaviour
   */
  const activeBudgets = budgets.filter((budget) => Number(budget?.amount) > 0);
  const breached = activeBudgets.filter(
    (budget) => (Number(budget?.spent) || 0) > Number(budget?.amount)
  );
  const nearLimit = activeBudgets.filter((budget) => {
    const amount = Number(budget?.amount) || 0;
    const spent = Number(budget?.spent) || 0;
    const percentage = amount > 0 ? (spent / amount) * 100 : 0;

    return percentage >= 80 && percentage <= 100;
  });

  if (breached.length) {
    insights.push({
      id: "budget-breaches",
      type: "risk",
      title: `${breached.length} budget${breached.length === 1 ? "" : "s"} over the limit`,
      message: `${breached
        .map((budget) => getCategoryLabel(budget.category))
        .join(", ")} ${breached.length === 1 ? "has" : "have"} already passed their monthly cap.`,
      category: "budgets",
      value: `${breached.length} of ${activeBudgets.length}`,
      actionLabel: "Adjust budgets",
    });
  } else if (nearLimit.length) {
    insights.push({
      id: "budget-warnings",
      type: "warning",
      title: "Approaching budget limits",
      message: `${nearLimit
        .map((budget) => getCategoryLabel(budget.category))
        .join(", ")} ${nearLimit.length === 1 ? "is" : "are"} at 80–100% of the monthly limit.`,
      category: "budgets",
      actionLabel: "Review budgets",
    });
  } else if (activeBudgets.length) {
    insights.push({
      id: "budget-healthy",
      type: "success",
      title: "Every budget is holding",
      message: `All ${activeBudgets.length} active budget${activeBudgets.length === 1 ? " is" : "s are"} still inside their limits this month.`,
      category: "budgets",
      actionLabel: "Open budgets",
    });
  } else {
    insights.push({
      id: "budget-missing",
      type: "info",
      title: "No budgets configured",
      message:
        "Budgets turn raw transactions into warnings before money is gone. Start with the category that dominates your spending.",
      category: "budgets",
      actionLabel: "Create a budget",
    });
  }

  /*
   * Goal pacing
   */
  const { target: goalTarget, progress: goalProgress } =
    calculateGoalTotals(goals);

  if (goalTarget > 0) {
    const progress = goalProgress;

    insights.push({
      id: "goal-progress",
      type: progress >= 60 ? "success" : "info",
      title: "Goal progress",
      message: `${Math.round(progress)}% of your ${goals.length} combined goal target${goals.length === 1 ? "" : "s"} is funded so far.`,
      category: "goals",
      value: `${Math.round(progress)}%`,
      actionLabel: "Open goals",
    });
  } else {
    insights.push({
      id: "goal-missing",
      type: "info",
      title: "No savings goals yet",
      message:
        "Goals give every surplus rupee a destination. An emergency fund of three months of spending is the usual starting point.",
      category: "goals",
      actionLabel: "Create a goal",
    });
  }

  const urgentGoal = (goals || [])
    .filter((goal) => (goal?.targetDate || goal?.deadline) && (Number(goal.currentAmount) || 0) < (Number(goal.targetAmount) || 0))
    .map((goal) => ({ goal, days: daysUntil(goal.targetDate || goal.deadline) }))
    .filter((entry) => entry.days !== null && entry.days >= 0 && entry.days <= 60)
    .sort((a, b) => a.days - b.days)[0];

  if (urgentGoal) {
    const remaining =
      (Number(urgentGoal.goal.targetAmount) || 0) -
      (Number(urgentGoal.goal.currentAmount) || 0);

    insights.push({
      id: `goal-deadline-${urgentGoal.goal.id || urgentGoal.goal._id}`,
      type: urgentGoal.days <= 21 ? "warning" : "info",
      title: `${urgentGoal.goal.name} is due soon`,
      message: `${urgentGoal.days} day${urgentGoal.days === 1 ? "" : "s"} left to add ${remaining.toLocaleString(
        "en-IN"
      )} before the deadline.`,
      category: "goals",
      value: `${urgentGoal.days} days left`,
      actionLabel: "Update progress",
    });
  }

  /*
   * Anomalies
   */
  anomalies.slice(0, 2).forEach((anomaly) => {
    insights.push({
      id: `insight-${anomaly.id}`,
      type: "warning",
      title: anomaly.title,
      message: anomaly.message,
      category: "anomaly",
      value: anomaly.amount,
      actionLabel: "Inspect the transaction",
    });
  });

  /*
   * Recorded risk
   */
  if (risk && risk.riskLevel !== "low" && !breached.length) {
    insights.push({
      id: "risk-summary",
      type: "risk",
      title:
        risk.riskLevel === "high" ? "High financial risk" : "Moderate financial risk",
      message: risk.message,
      category: "risk",
      actionLabel: "See how to improve",
    });
  }

  return insights;
};

/*
 * Dashboard shortlist: the three observations with the most impact.
 */
const TYPE_WEIGHT = { risk: 4, warning: 3, ai: 2, success: 2, info: 1 };

export const getQuickInsights = (insights = [], limit = 3) =>
  [...insights]
    .sort((a, b) => (TYPE_WEIGHT[b.type] || 0) - (TYPE_WEIGHT[a.type] || 0))
    .slice(0, limit);

/*
 * Counts for InsightSummary.
 */
export const summarizeInsights = (insights = [], anomalies = [], risk = null) => {
  const riskSummaryCount =
    insights.filter((insight) => insight.type === "risk").length;
  const externalRiskCount =
    riskSummaryCount === 0 && risk && risk.riskLevel !== "low" ? 1 : 0;

  return {
    totalInsights: insights.length,
    riskCount: riskSummaryCount + externalRiskCount,
    anomalyCount:
      anomalies.length ||
      insights.filter((insight) => insight.category === "anomaly").length,
    actionableCount: insights.filter((insight) => Boolean(insight.actionLabel)).length,
  };
};

/*
 * Prediction-derived observation, reused by the insights and prediction pages.
 */
export const buildPredictionInsight = (prediction) => {
  if (!prediction) {
    return null;
  }

  const amount = Number(prediction.predictedAmount) || 0;

  return {
    id: `prediction-${prediction.id || prediction._id || prediction.createdAt}`,
    type: "ai",
    title: "Forecast for next month",
    message: `Based on your recorded history, spending of ${formatCurrency(
      amount
    )} is expected for ${prediction.period || "the coming month"}.`,
    category: "prediction",
    value: amount,
    actionLabel: "Open predictions",
  };
};