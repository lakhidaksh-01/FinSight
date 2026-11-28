import test from "node:test";
import assert from "node:assert/strict";

import {
  assessFinancialRisk,
  buildInsights,
  detectExpenseAnomalies,
} from "./insights.js";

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
