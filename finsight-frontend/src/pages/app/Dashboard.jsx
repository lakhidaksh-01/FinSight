import { ArrowDownRight, ArrowUpRight, PiggyBank, ReceiptText } from "lucide-react";
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import ErrorState from "../../components/common/ErrorState";
import LoadingSkeleton from "../../components/common/LoadingSkeleton";
import MetricCard from "../../components/common/MetricCard";
import {
  AnimatedNumber,
  StaggerContainer,
  StaggerItem,
} from "../../components/common/MotionPrimitives";
import BudgetOverview from "../../components/dashboard/BudgetOverview";
import FinancialHealthCard from "../../components/dashboard/FinancialHealthCard";
import QuickActions from "../../components/dashboard/QuickActions";
import QuickInsights from "../../components/dashboard/QuickInsights";
import RecentTransactions from "../../components/dashboard/RecentTransactions";
import Breadcrumbs from "../../components/layout/Breadcrumbs";
import PageHeader from "../../components/layout/PageHeader";
import { useAnalytics } from "../../hooks/useAnalytics";
import { useAuth } from "../../hooks/useAuth";
import { buildTransactionFeed } from "../../utils/calculations";
import { formatCurrency } from "../../utils/formatCurrency";

export default function Dashboard() {
  const { user } = useAuth();
  const {
    loading,
    error,
    refresh,
    summary,
    series,
    budgets,
    quickInsights,
    health,
    expenses,
    incomes,
  } = useAnalytics();
  const transactions = buildTransactionFeed(expenses, incomes, 6);
  const periodLabel = series.length
    ? `${series[0].label} – ${series[series.length - 1].label}`
    : "Last 6 months";

  const metricCards = [
    {
      label: "Income",
      value: (
        <AnimatedNumber
          value={summary.totalIncome}
          formatter={(v) => formatCurrency(v)}
        />
      ),
      detail: "Selected period",
      icon: ArrowUpRight,
      tone: "success",
    },
    {
      label: "Expenses",
      value: (
        <AnimatedNumber
          value={summary.totalExpenses}
          formatter={(v) => formatCurrency(v)}
        />
      ),
      detail: "Selected period",
      icon: ArrowDownRight,
      tone: "danger",
    },
    {
      label: "Net savings",
      value: (
        <AnimatedNumber
          value={summary.savings}
          formatter={(v) => formatCurrency(v)}
        />
      ),
      detail: `${summary.savingsRate}% savings rate`,
      icon: PiggyBank,
      tone: summary.savings >= 0 ? "info" : "danger",
    },
    {
      label: "Transactions",
      value: (
        <AnimatedNumber
          value={summary.transactionCount}
          formatter={(v) => Math.round(v).toLocaleString()}
        />
      ),
      detail: "Income and expenses",
      icon: ReceiptText,
      tone: "primary",
    },
  ];

  const maxCashFlow =
    Math.max(
      ...series.map((item) => Math.max(item.income, item.expenses)),
      1
    ) || 1;

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Dashboard" }]} />
      <PageHeader
        eyebrow="Your finances"
        title={`Financial overview${user?.name ? `, ${user.name.split(" ")[0]}` : ""}`}
        description={`A current view of your money · ${periodLabel}`}
      />
      {error && <ErrorState message={error} onRetry={refresh} />}

      {loading && series.length === 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <LoadingSkeleton className="h-32" count={4} />
        </div>
      ) : (
        <StaggerContainer className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metricCards.map((card) => (
            <StaggerItem key={card.label}>
              <MetricCard {...card} />
            </StaggerItem>
          ))}
        </StaggerContainer>
      )}

      {loading && series.length > 0 && (
        <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)]" />
          <span>Refreshing your financial overview…</span>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[1.4fr_0.6fr]">
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 shadow-[var(--shadow-sm)] sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold tracking-tight text-[var(--text-primary)]">
                Monthly cash flow
              </h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Income compared with expenses
              </p>
            </div>
            <Link
              to="/app/analytics"
              className="rounded-lg px-2.5 py-1 text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-strong)]"
            >
              View analytics
            </Link>
          </div>

          <div className="mt-6 space-y-3.5">
            {series.map((point, index) => (
              <div
                key={point.key}
                className="grid grid-cols-[48px_1fr_92px] items-center gap-3 text-xs"
              >
                <span className="font-medium text-[var(--text-muted)]">
                  {point.label}
                </span>
                <div className="space-y-1.5">
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-raised)]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(point.income / maxCashFlow) * 100}%` }}
                      transition={{
                        duration: 0.55,
                        delay: index * 0.05,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="h-full rounded-full bg-[var(--success)]"
                    />
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-raised)]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(point.expenses / maxCashFlow) * 100}%` }}
                      transition={{
                        duration: 0.55,
                        delay: 0.04 + index * 0.05,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="h-full rounded-full bg-[var(--warning)]"
                    />
                  </div>
                </div>
                <span className="text-right font-semibold text-[var(--text-primary)] tabular-nums">
                  {formatCurrency(point.savings, undefined, { compact: true })}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 flex items-center gap-4 border-t border-[var(--border-subtle)] pt-4 text-[11px] font-medium text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[var(--success)]" />
              Income
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[var(--warning)]" />
              Expenses
            </span>
          </div>
        </section>

        <FinancialHealthCard
          score={health.score}
          label={health.label}
          description={health.description}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <BudgetOverview budgets={budgets} />
        <QuickInsights insights={quickInsights} />
      </div>

      <QuickActions />
      <RecentTransactions transactions={transactions} />
    </div>
  );
}
