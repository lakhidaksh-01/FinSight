import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, PiggyBank } from "lucide-react";
import { motion } from "motion/react";
import CategoryChart from "../../components/analytics/CategoryChart";
import IncomeExpenseChart from "../../components/analytics/IncomeExpenseChart";
import SavingsChart from "../../components/analytics/SavingsChart";
import TrendChart from "../../components/analytics/TrendChart";
import ErrorState from "../../components/common/ErrorState";
import LoadingSkeleton from "../../components/common/LoadingSkeleton";
import MetricCard from "../../components/common/MetricCard";
import {
  AnimatedNumber,
  StaggerContainer,
  StaggerItem,
} from "../../components/common/MotionPrimitives";
import PageHeader from "../../components/layout/PageHeader";
import Breadcrumbs from "../../components/layout/Breadcrumbs";
import { ANALYTICS_PERIODS } from "../../constants/app";
import { useAnalytics } from "../../hooks/useAnalytics";
import { formatCurrency } from "../../utils/formatCurrency";

export default function Analytics() {
  const {
    months,
    setMonths,
    loading,
    error,
    refresh,
    summary,
    series,
    categoryBreakdown,
    comparison,
  } = useAnalytics();
  const [period, setPeriod] = useState(String(months));
  const selectPeriod = (value) => {
    setPeriod(value);
    setMonths(Number(value));
  };
  const savingsSeries = series.map((item) => ({ ...item, amount: item.savings }));

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Analytics" }]} />
      <PageHeader
        title="Analytics"
        eyebrow="Intelligence"
        description="Explore how your income, spending and savings move over time."
        action={
          <div
            role="group"
            aria-label="Analytics period"
            className="flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-1"
          >
            {ANALYTICS_PERIODS.map((item) => {
              const active = period === String(item.value);
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => selectPeriod(String(item.value))}
                  className={`relative rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors duration-200 ${
                    active
                      ? "text-[var(--text-on-accent)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="analytics-period-pill"
                      transition={{ type: "spring", stiffness: 360, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[var(--accent)] shadow-[var(--shadow-xs)]"
                    />
                  )}
                  <span className="relative z-10">
                    {item.label.replace("Last ", "")}
                  </span>
                </button>
              );
            })}
          </div>
        }
      />
      {error && <ErrorState message={error} onRetry={refresh} />}
      {loading && series.length === 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <LoadingSkeleton className="h-32" count={4} />
        </div>
      ) : (
        <StaggerContainer className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StaggerItem>
            <MetricCard
              label="Income"
              value={
                <AnimatedNumber
                  value={summary.totalIncome}
                  formatter={(v) => formatCurrency(v)}
                />
              }
              detail={
                comparison.incomeChange === null
                  ? "No previous-month data"
                  : `${comparison.incomeChange >= 0 ? "+" : ""}${comparison.incomeChange}% vs previous month`
              }
              icon={ArrowUpRight}
              tone="success"
            />
          </StaggerItem>
          <StaggerItem>
            <MetricCard
              label="Expenses"
              value={
                <AnimatedNumber
                  value={summary.totalExpenses}
                  formatter={(v) => formatCurrency(v)}
                />
              }
              detail={
                comparison.expenseChange === null
                  ? "No previous-month data"
                  : `${comparison.expenseChange >= 0 ? "+" : ""}${comparison.expenseChange}% vs previous month`
              }
              icon={ArrowDownRight}
              tone="danger"
            />
          </StaggerItem>
          <StaggerItem>
            <MetricCard
              label="Savings"
              value={
                <AnimatedNumber
                  value={summary.savings}
                  formatter={(v) => formatCurrency(v)}
                />
              }
              detail={`${summary.savingsRate}% savings rate`}
              icon={PiggyBank}
              tone="info"
            />
          </StaggerItem>
          <StaggerItem>
            <MetricCard
              label="Average monthly spending"
              value={
                <AnimatedNumber
                  value={summary.averageMonthlyExpense}
                  formatter={(v) => formatCurrency(v)}
                />
              }
              detail={`Across ${months} months`}
              icon={ArrowDownRight}
              tone="primary"
            />
          </StaggerItem>
        </StaggerContainer>
      )}
      {loading && series.length > 0 && (
        <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)]" />
          <span>Calculating your financial trends…</span>
        </div>
      )}

      <TrendChart
        data={series}
        title="Financial trends"
        description="Monthly income, expenses and net savings."
      />

      <div className="grid gap-4 xl:grid-cols-2">
        <CategoryChart data={categoryBreakdown} />
        <IncomeExpenseChart
          data={series}
          title="Income and expenses"
        />
        <SavingsChart data={savingsSeries} />
      </div>
    </div>
  );
}
