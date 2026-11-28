import test from "node:test";
import assert from "node:assert/strict";

import {
  assessFinancialRisk,
  buildInsights,
  detectExpenseAnomalies,
} from "./insights.js";
import { formatCurrency } from "./formatCurrency.js";

test("budget risk is based on actual overages, not total category spend", () => {
  const result = assessFinancialRisk({
    income: 2000,
    expenses: 1000,
    budgets: [{ amount: 200, spent: 300 }],
  });

  assert.equal(result.riskLevel, "low");
  assert.equal(result.amount, null);
});

test("expense anomaly baseline excludes the flagged transaction", () => {
  const anomalies = detectExpenseAnomalies([
    { id: "food-1", category: "Food", amount: 100 },
    { id: "food-2", category: "Food", amount: 100 },
    { id: "food-3", category: "Food", amount: 1000 },
    { id: "other-1", category: "Other", amount: 50 },
  ]);

  assert.equal(anomalies[0].message.includes("10.0x"), true);
  assert.equal(anomalies[0].message.includes("transaction of 100."), true);
});

test("income insight describes category concentration rather than source count", () => {
  const insight = buildInsights({
    incomes: [
      { category: "Salary", amount: 1000, description: "Employer A" },
      { category: "Salary", amount: 2000, description: "Employer B" },
    ],
  }).find((item) => item.id === "income-dependency");

  assert.equal(insight.title, "Income concentrated in one category");
  assert.match(insight.message, /not how many employers or clients/);
});

test("single-transaction category insight does not claim a recurring spending pattern", () => {
  const insight = buildInsights({
    expenses: [{ category: "Shopping", amount: 600 }],
    currentMonthExpenses: [{ category: "Shopping", amount: 600 }],
  }).find((item) => item.id === "category-concentration");

  assert.match(insight.title, /largest recorded category/);
  assert.match(insight.message, /may not reflect a recurring pattern/);
  assert.equal(insight.actionLabel, "Review expenses");
});

test("spending comparison identifies equivalent periods and shows currency", () => {
  const insight = buildInsights({
    analytics: { totalIncome: 1000, totalExpenses: 60 },
    currentMonthExpenses: [],
    previousMonthExpenses: [{ amount: 60 }],
  }).find((item) => item.id === "spending-momentum");

  assert.match(insight.message, /same point last month/);
  assert.match(insight.message, new RegExp(formatCurrency(60).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(insight.message, new RegExp(formatCurrency(0).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
});
