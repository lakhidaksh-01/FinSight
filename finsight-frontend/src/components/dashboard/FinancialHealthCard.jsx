import { HeartPulse, ShieldCheck, TriangleAlert } from "lucide-react";
import { motion } from "motion/react";
import { AnimatedNumber } from "../common/MotionPrimitives";

/*
 * FinancialHealthCard
 * -------------------
 * Visual representation of the user's overall financial condition.
 */
function FinancialHealthCard({
  score = 0,
  label = "Getting Started",
  description = "Add more financial activity to build your health score.",
}) {
  const safeScore = Math.min(100, Math.max(0, Number(score) || 0));

  const getScoreStyle = () => {
    if (safeScore >= 75) {
      return {
        color: "var(--success)",
        badge: "bg-[var(--success-soft)] text-[var(--success)]",
        icon: ShieldCheck,
      };
    }
    if (safeScore >= 50) {
      return {
        color: "var(--info)",
        badge: "bg-[var(--info-soft)] text-[var(--info)]",
        icon: HeartPulse,
      };
    }
    return {
      color: "var(--warning)",
      badge: "bg-[var(--warning-soft)] text-[var(--warning)]",
      icon: TriangleAlert,
    };
  };

  const scoreStyle = getScoreStyle();
  const ScoreIcon = scoreStyle.icon;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - safeScore / 100);

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 shadow-[var(--shadow-sm)] sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Financial Health
          </p>
          <h3 className="mt-1 font-display text-lg font-bold tracking-tight text-[var(--text-primary)]">
            {label}
          </h3>
        </div>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${scoreStyle.badge}`}
        >
          <ScoreIcon size={19} strokeWidth={2} />
        </div>
      </div>

      <div className="mt-6 flex items-center gap-5">
        <div className="relative flex h-26 w-26 shrink-0 items-center justify-center">
          <svg
            className="h-full w-full -rotate-90"
            viewBox="0 0 100 100"
            aria-hidden="true"
          >
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="var(--surface-raised)"
              strokeWidth="9"
            />
            <motion.circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke={scoreStyle.color}
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              <AnimatedNumber value={safeScore} />
            </span>
            <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              / 100
            </span>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          {description}
        </p>
      </div>
    </div>
  );
}

export default FinancialHealthCard;
