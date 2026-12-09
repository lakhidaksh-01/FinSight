import { useRef, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  FileSpreadsheet,
  PiggyBank,
  ReceiptText,
} from "lucide-react";
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import Button from "../../components/common/Button";
import ErrorState from "../../components/common/ErrorState";
import LoadingSkeleton from "../../components/common/LoadingSkeleton";
import MetricCard from "../../components/common/MetricCard";
import Modal from "../../components/common/Modal";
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
import { usePaytmStatementImport } from "../../hooks/usePaytmStatementImport";
import { ANALYTICS_PERIODS } from "../../constants/app";
import { buildTransactionFeed } from "../../utils/calculations";
import { formatCurrency } from "../../utils/formatCurrency";
import { formatDate } from "../../utils/formatDate";

export default function Dashboard() {
  const { user } = useAuth();
  const {
    loading,
    error,
    refresh,
    months,
    setMonths,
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
  const fileInputRef = useRef(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importRows, setImportRows] = useState([]);
  const [importError, setImportError] = useState("");
  const [period, setPeriod] = useState(String(months));
  const { importing, importTransactions } =
    usePaytmStatementImport(refresh);

  const selectStatement = () => fileInputRef.current?.click();

  const handleStatementSelected = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      toast.error("Choose a Paytm .xlsx statement file.");
      return;
    }

    setImportError("");
    try {
      const { readPaytmStatement } = await import("../../utils/paytmStatement");
      const rows = await readPaytmStatement(file);
      setImportRows(rows);
      setImportOpen(true);
    } catch (parseError) {
      toast.error(parseError.message || "Could not read this Paytm statement.");
    }
  };

  const runStatementImport = async () => {
    setImportError("");
    try {
      const result = await importTransactions(importRows);
      setImportRows([]);
      setImportOpen(false);
      toast.success(`${result.importedCount} Paytm transactions imported`);
    } catch (importFailure) {
      const completed = importFailure.importedCount || 0;
      if (completed) {
        setImportRows((previous) => previous.slice(completed));
        setImportError(
          `${completed} transaction${completed === 1 ? "" : "s"} imported. The next transaction could not be saved: ${importFailure.message}`
        );
      } else {
        setImportError(importFailure.message || "Could not import this statement.");
      }
    }
  };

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
        action={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <div
              role="group"
              aria-label="Dashboard period"
              className="flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-1"
            >
              {ANALYTICS_PERIODS.map((item) => {
                const active = period === String(item.value);
                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setPeriod(String(item.value));
                      setMonths(item.value);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-[var(--accent)] text-[var(--text-on-accent)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {item.label.replace("Last ", "")}
                  </button>
                );
              })}
            </div>
            <Button
              variant="outline"
              icon={FileSpreadsheet}
              onClick={selectStatement}
            >
              Import Paytm Excel
            </Button>
          </div>
        }
      />
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        onChange={handleStatementSelected}
        className="hidden"
        aria-label="Select Paytm Excel statement"
      />
      <Modal
        isOpen={importOpen}
        onClose={() => {
          if (!importing) {
            setImportOpen(false);
            setImportError("");
          }
        }}
        title="Import Paytm statement"
        description="Only Amount, Date, and Tags from the Passbook Payment History sheet are used."
        size="large"
      >
        {importError && (
          <p role="alert" className="mb-4 rounded-lg border border-[var(--danger)]/20 bg-[var(--danger-soft)] px-3 py-2.5 text-sm text-[var(--danger)]">
            {importError}
          </p>
        )}
        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-[var(--surface-raised)] p-4 text-sm">
            <p className="text-[var(--text-muted)]">Transactions remaining</p>
            <p className="mt-1 text-lg font-semibold text-[var(--text-primary)]">{importRows.length}</p>
          </div>
          <div className="rounded-xl bg-[var(--surface-raised)] p-4 text-sm">
            <p className="text-[var(--text-muted)]">Expenses</p>
            <p className="mt-1 text-lg font-semibold text-[var(--text-primary)]">
              {importRows.filter((row) => row.type === "expense").length}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--surface-raised)] p-4 text-sm">
            <p className="text-[var(--text-muted)]">Income</p>
            <p className="mt-1 text-lg font-semibold text-[var(--text-primary)]">
              {importRows.filter((row) => row.type === "income").length}
            </p>
          </div>
        </div>
        <div className="mb-5 max-h-72 overflow-auto rounded-xl border border-[var(--border-subtle)]">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-[var(--surface-raised)] text-xs uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {importRows.map((row, index) => (
                <tr key={`${row.date}-${index}`}>
                  <td className="px-4 py-3 capitalize">{row.type}</td>
                  <td className="px-4 py-3">{formatDate(row.date)}</td>
                  <td className="px-4 py-3">{row.category}</td>
                  <td className="px-4 py-3 text-right">{formatCurrency(row.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col-reverse gap-3 border-t border-[var(--border-subtle)] pt-5 sm:flex-row sm:justify-end">
          <Button
            variant="outline"
            disabled={importing}
            onClick={() => {
              setImportOpen(false);
              setImportError("");
            }}
          >
            Cancel
          </Button>
          <Button
            icon={FileSpreadsheet}
            loading={importing}
            disabled={!importRows.length}
            onClick={runStatementImport}
          >
            Import {importRows.length} transactions
          </Button>
        </div>
      </Modal>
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
