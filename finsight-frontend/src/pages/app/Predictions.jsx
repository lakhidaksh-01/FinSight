import { useState } from "react";
import { Activity, BrainCircuit, TrendingDown, TrendingUp } from "lucide-react";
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
  const anomalyMethodLabel = anomalyModel?.toLowerCase().includes("isolationforest")
    ? "Isolation Forest"
    : anomalyModel?.toLowerCase().includes("fallback")
      ? "Statistical fallback (not Isolation Forest)"
      : anomalyModel || "Not available";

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
        description="A transparent projection based on your recorded spending history."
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
        <div className="rounded-2xl border border-[var(--warning)]/20 bg-[var(--warning-soft)] px-4 py-3 text-sm text-[var(--warning)]">
          This estimate is based on limited history. Add at least three months of expenses for a more reliable trend.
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
            detail={forecast[0]?.label || "Forecast unavailable"}
            icon={Activity}
            tone="warning"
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
                : "Based on recent spending"
            }
            icon={BrainCircuit}
            tone="info"
          />
        </StaggerItem>
        <StaggerItem>
          <MetricCard
            label="Trend direction"
            value={
              trend === "up"
                ? "Rising"
                : trend === "down"
                  ? "Falling"
                  : "Stable"
            }
            detail="Expense trajectory"
            icon={trendIcon}
            tone={trend === "up" ? "danger" : "success"}
          />
        </StaggerItem>
        <StaggerItem>
          <MetricCard
            label="Latest saved estimate"
            value={
              <AnimatedNumber
                value={latest?.predictedAmount || 0}
                formatter={(v) => formatCurrency(v)}
              />
            }
            detail={latest?.period || "No saved prediction yet"}
            icon={Activity}
            tone="success"
          />
        </StaggerItem>
      </StaggerContainer>

      <div className="flex flex-wrap items-end gap-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4 shadow-[var(--shadow-sm)] sm:p-5">
        <div className="grid gap-2 text-xs">
          <label className="font-medium text-[var(--text-muted)]">History window</label>
          <select
            value={historyMonths}
            onChange={(event) => setHistoryMonths(event.target.value)}
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          >
            <option value="3">3 months</option>
            <option value="6">6 months</option>
            <option value="12">12 months</option>
          </select>
        </div>
        <div className="grid gap-2 text-xs">
          <label className="font-medium text-[var(--text-muted)]">Forecast horizon</label>
          <select
            value={horizon}
            onChange={(event) => setHorizon(event.target.value)}
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          >
            {[1, 2, 3, 6, 9, 12].map((months) => (
              <option key={months} value={months}>
                {months} {months === 1 ? "month" : "months"}
              </option>
            ))}
          </select>
        </div>
        <p className="ml-auto max-w-sm text-xs leading-5 text-[var(--text-muted)]">
          Forecasts estimate future monthly spending from your recorded expenses.
          They are estimates, not guaranteed outcomes or financial advice.
        </p>
      </div>

      <section
        aria-label="Monthly spending anomaly check"
        className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4 shadow-[var(--shadow-sm)] sm:p-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold tracking-tight text-[var(--text-primary)]">
            Unusual spending check
          </h2>
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            Method: {anomalyMethodLabel}
          </span>
        </div>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--text-muted)]">
          Checks your expenses across at least {anomalyMinimumMonths || 3} months
          to spot spending that is unusually high or low compared to your normal
          pattern.
        </p>
        {!latest && !loading ? (
          <p className="mt-3 rounded-xl bg-[var(--surface-raised)] px-3 py-2 text-sm text-[var(--text-secondary)]">
            Generate a forecast to check your spending history for unusual expenses.
          </p>
        ) : anomalyCount > 0 ? (
          <>
            <p className="mt-3 text-sm font-medium text-[var(--warning)]">
              {anomalyCount} unusual {anomalyGranularity === "expense_transactions" ? "expense" : "month"}{anomalyCount === 1 ? "" : "s"} to review
            </p>
            <ul className="mt-2 divide-y divide-[var(--border-subtle)]">
              {anomalies.map((anomaly, index) => (
                <li
                  key={`${anomaly.date}-${anomaly.amount}-${index}`}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {anomaly.category && anomaly.category !== "Expense" && (
                        <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-2 py-0.5 text-xs font-medium text-[var(--text-primary)]">
                          {anomaly.category}
                        </span>
                      )}
                      <span className="font-medium text-[var(--text-primary)]">
                        {anomalyGranularity === "expense_transactions"
                          ? formatDate(anomaly.date)
                          : formatMonthYear(anomaly.date)}
                      </span>
                      {anomaly.description && (
                        <span className="text-xs text-[var(--text-muted)]">
                          ({anomaly.description})
                        </span>
                      )}
                    </div>
                    {anomaly.deviationPercent != null && (
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                        {anomaly.deviationPercent > 0
                          ? `${anomaly.deviationPercent}% higher than your typical ${formatCurrency(anomaly.typicalAmount || 0)}`
                          : `${Math.abs(anomaly.deviationPercent)}% lower than your typical ${formatCurrency(anomaly.typicalAmount || 0)}`}
                      </p>
                    )}
                  </div>
                  <span className="font-semibold text-[var(--text-primary)] numeric">
                    {formatCurrency(anomaly.amount)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-3 rounded-xl bg-[var(--surface-raised)] px-3 py-2 text-sm text-[var(--text-secondary)]">
            No unusual spending detected — your expenses are within your normal range.
          </p>
        )}
      </section>

      <PredictionChart
        data={chartSeries}
        title="Spending forecast"
        description="Historical monthly expenses and projected future spending."
      />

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
              <h2 className="font-display font-semibold tracking-tight text-[var(--text-primary)]">
                {selected.period || "Saved prediction"}
              </h2>
              <p className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
                {formatCurrency(selected.predictedAmount)}
              </p>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Forecast accuracy: {selected.metadata?.fitScore == null
                  ? "Not enough data"
                  : `${Number(selected.metadata.fitScore).toFixed(0)}%`}
              </p>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="mt-5 rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-raised)]"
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
