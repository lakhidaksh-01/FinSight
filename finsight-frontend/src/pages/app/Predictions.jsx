import { useState } from "react";
import {
  Activity,
  BrainCircuit,
  CalendarRange,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import PredictionChart from "../../components/predictions/PredictionChart";
import PredictionHistory from "../../components/predictions/PredictionHistory";
import Button from "../../components/common/Button";
import ErrorState from "../../components/common/ErrorState";
import MetricCard from "../../components/common/MetricCard";
import {
  AnimatedNumber,
  StaggerContainer,
  StaggerItem,
} from "../../components/common/MotionPrimitives";
import ModelInfo from "../../components/predictions/ModelInfo";
import PageHeader from "../../components/layout/PageHeader";
import Breadcrumbs from "../../components/layout/Breadcrumbs";
import { usePredictions } from "../../hooks/usePredictions";
import { formatCurrency } from "../../utils/formatCurrency";
import { formatDate, formatMonthYear } from "../../utils/formatDate";

export default function Predictions() {
  const {
    historyMonths,
    setHistoryMonths,
    horizon,
    setHorizon,
    forecast,
    chartSeries,
    fitScore,
    fitScoreMethod,
    evaluation,
    anomalyModel,
    anomalyGranularity,
    anomalyMinimumMonths,
    trend,
    insufficientData,
    generating,
    generate,
    history,
    latest,
    loading,
    error,
    refresh,
    anomalies,
    anomalyCount,
  } = usePredictions();
  const [selected, setSelected] = useState(null);
  const trendIcon =
    trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : Activity;
  const projectedTotal = forecast.reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0
  );
  const anomalyMethodLabel = anomalyModel?.toLowerCase().includes("isolationforest")
    ? "Isolation Forest"
    : anomalyModel?.toLowerCase().includes("fallback")
      ? "Statistical check"
      : anomalyModel || "Isolation Forest";

  const save = async () => {
    try {
      const records = await generate();
      toast.success(`${records.length} forecast months saved`);
    } catch (saveError) {
      toast.error(saveError.message || "Could not save this forecast.");
    }
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Predictions" }]} />
      <PageHeader
        title="Predictions"
        eyebrow="Intelligence"
        description="Smart monthly spending forecasts and unusual expense alerts based on your real history."
        action={
          <Button
            onClick={save}
            loading={generating || loading}
            icon={BrainCircuit}
          >
            Generate forecast
          </Button>
        }
      />
      {error && <ErrorState message={error} onRetry={refresh} />}
      {insufficientData && !loading && (
        <div className="rounded-2xl border border-[var(--warning)]/25 bg-[var(--warning-soft)] px-4 py-3 text-sm text-[var(--warning)]">
          Add expenses across at least 3 months to unlock accurate forecasts and unusual spending detection.
        </div>
      )}

      <StaggerContainer className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StaggerItem>
          <MetricCard
            label="Next month estimate"
            value={
              forecast.length ? (
                <AnimatedNumber
                  value={forecast[0].amount}
                  formatter={(v) => formatCurrency(v)}
                />
              ) : (
                "—"
              )
            }
            detail={forecast[0]?.label ? `Projected for ${forecast[0].label}` : "Generate a forecast"}
            icon={Activity}
            tone="warning"
          />
        </StaggerItem>
        <StaggerItem>
          <MetricCard
            label="Projected total"
            value={
              forecast.length ? (
                <AnimatedNumber
                  value={projectedTotal}
                  formatter={(v) => formatCurrency(v)}
                />
              ) : (
                "—"
              )
            }
            detail={
              forecast.length
                ? `Across next ${forecast.length} ${forecast.length === 1 ? "month" : "months"}`
                : "No forecast yet"
            }
            icon={CalendarRange}
            tone="success"
          />
        </StaggerItem>
        <StaggerItem>
          <MetricCard
            label="Spending trend"
            value={
              trend === "up"
                ? "Rising"
                : trend === "down"
                  ? "Falling"
                  : "Stable"
            }
            detail={`Based on last ${historyMonths} months`}
            icon={trendIcon}
            tone={trend === "up" ? "danger" : "success"}
          />
        </StaggerItem>
        <StaggerItem>
          <MetricCard
            label="Forecast accuracy"
            value={
              fitScore === null ? (
                "Not enough data"
              ) : (
                <AnimatedNumber
                  value={Number(fitScore)}
                  formatter={(v) => `${v.toFixed(0)}%`}
                />
              )
            }
            detail={
              fitScore === null
                ? "Needs 3+ months of data"
                : "Tested against recent months"
            }
            icon={BrainCircuit}
            tone="info"
          />
        </StaggerItem>
      </StaggerContainer>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4 shadow-[var(--shadow-sm)] sm:p-5">
        <div className="flex flex-wrap items-end gap-4">
          <div className="grid gap-1.5 text-xs">
            <label className="font-medium text-[var(--text-muted)]">Based on last</label>
            <select
              value={historyMonths}
              onChange={(event) => setHistoryMonths(event.target.value)}
              className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-3 text-sm font-medium text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            >
              <option value="3">3 months</option>
              <option value="6">6 months</option>
              <option value="12">12 months</option>
            </select>
          </div>
          <div className="grid gap-1.5 text-xs">
            <label className="font-medium text-[var(--text-muted)]">Predict next</label>
            <select
              value={horizon}
              onChange={(event) => setHorizon(event.target.value)}
              className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-3 text-sm font-medium text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            >
              {[1, 2, 3, 6, 9, 12].map((months) => (
                <option key={months} value={months}>
                  {months} {months === 1 ? "month" : "months"}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col items-start gap-1 sm:items-end">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
            <Sparkles size={13} className="text-[var(--accent)]" />
            Linear Regression &bull; Isolation Forest
          </span>
          <p className="text-xs text-[var(--text-muted)]">
            Using your last {historyMonths} months to project the next {horizon}{" "}
            {Number(horizon) === 1 ? "month" : "months"}.
          </p>
        </div>
      </div>

      {forecast.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {forecast.map((item, index) => (
            <div
              key={`${item.key}-${index}`}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] px-4 py-3.5 shadow-[var(--shadow-sm)]"
            >
              <p className="text-xs font-medium text-[var(--text-muted)]">
                {item.label}
              </p>
              <p className="mt-1 font-display text-lg font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
                {formatCurrency(item.amount)}
              </p>
            </div>
          ))}
        </div>
      )}

      <PredictionChart
        data={chartSeries}
        title="Spending forecast"
        description="Your actual monthly spending compared with projected upcoming months."
      />

      <section
        aria-label="Unusual spending check"
        className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 shadow-[var(--shadow-sm)] sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                anomalyCount > 0
                  ? "bg-[var(--warning-soft)] text-[var(--warning)]"
                  : "bg-[var(--success-soft)] text-[var(--success)]"
              }`}
            >
              {anomalyCount > 0 ? <ShieldAlert size={19} /> : <ShieldCheck size={19} />}
            </div>
            <div>
              <h2 className="font-semibold tracking-tight text-[var(--text-primary)]">
                Unusual spending check
              </h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Scans at least {anomalyMinimumMonths || 3} months of expenses using {anomalyMethodLabel} to flag unusually high or low spending.
              </p>
            </div>
          </div>

          {latest && (
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                anomalyCount > 0
                  ? "bg-[var(--warning-soft)] text-[var(--warning)]"
                  : "bg-[var(--success-soft)] text-[var(--success)]"
              }`}
            >
              {anomalyCount > 0
                ? `${anomalyCount} unusual ${anomalyGranularity === "expense_transactions" ? "expense" : "month"}${anomalyCount === 1 ? "" : "s"}`
                : "All clear"}
            </span>
          )}
        </div>

        {!latest && !loading ? (
          <p className="mt-4 rounded-2xl bg-[var(--surface-raised)] px-4 py-3 text-sm text-[var(--text-secondary)]">
            Click <strong>Generate forecast</strong> above to scan your spending history for unusual expenses.
          </p>
        ) : anomalyCount > 0 ? (
          <ul className="mt-4 divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-raised)]/50 px-4">
            {anomalies.map((anomaly, index) => (
              <li
                key={`${anomaly.date}-${anomaly.amount}-${index}`}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {anomaly.category && anomaly.category !== "Expense" && (
                      <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-2.5 py-0.5 text-xs font-semibold text-[var(--text-primary)]">
                        {anomaly.category}
                      </span>
                    )}
                    <span className="font-medium text-[var(--text-primary)]">
                      {anomalyGranularity === "expense_transactions"
                        ? formatDate(anomaly.date)
                        : formatMonthYear(anomaly.date)}
                    </span>
                    {anomaly.description && (
                      <span className="truncate text-xs text-[var(--text-muted)]">
                        &bull; {anomaly.description}
                      </span>
                    )}
                  </div>
                  {anomaly.deviationPercent != null && (
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      {anomaly.deviationPercent > 0
                        ? `${anomaly.deviationPercent}% higher than your typical ${formatCurrency(anomaly.typicalAmount || 0)}`
                        : `${Math.abs(anomaly.deviationPercent)}% lower than your typical ${formatCurrency(anomaly.typicalAmount || 0)}`}
                    </p>
                  )}
                </div>
                <span className="font-display text-base font-bold text-[var(--warning)] tabular-nums">
                  {formatCurrency(anomaly.amount)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 rounded-2xl bg-[var(--surface-raised)] px-4 py-3 text-sm text-[var(--text-secondary)]">
            No unusual spending detected — your expenses are consistent with your normal pattern.
          </p>
        )}
      </section>

      <ModelInfo
        modelName={latest?.model}
        fitScore={fitScore}
        fitScoreMethod={fitScoreMethod}
        evaluation={evaluation}
        dataPoints={latest?.metadata?.dataPoints ?? null}
      />

      <PredictionHistory predictions={history} onSelect={setSelected} />

      <AnimatePresence>
        {selected && (
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
            onClick={() => setSelected(null)}
          >
            <motion.section
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: "spring", stiffness: 340, damping: 30 }}
              className="w-full max-w-sm rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6 shadow-[var(--shadow-lg)]"
              onClick={(event) => event.stopPropagation()}
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                Saved Forecast
              </p>
              <h2 className="mt-1 font-display text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                {selected.period || "Saved prediction"}
              </h2>
              <p className="mt-3 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
                {formatCurrency(selected.predictedAmount)}
              </p>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Forecast accuracy:{" "}
                {selected.metadata?.fitScore == null
                  ? "Not enough data"
                  : `${Number(selected.metadata.fitScore).toFixed(0)}%`}
              </p>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="mt-5 w-full rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-raised)]"
              >
                Close
              </button>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
