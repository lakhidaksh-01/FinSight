import { motion } from "motion/react";

/*
 * MetricCard
 * ----------
 * Premium financial summary card.
 */
export default function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = "primary",
}) {
  const tones = {
    primary: {
      icon: "bg-[var(--accent-soft)] text-[var(--accent)]",
      glow: "bg-[var(--accent)]",
    },
    success: {
      icon: "bg-[var(--success-soft)] text-[var(--success)]",
      glow: "bg-[var(--success)]",
    },
    warning: {
      icon: "bg-[var(--warning-soft)] text-[var(--warning)]",
      glow: "bg-[var(--warning)]",
    },
    danger: {
      icon: "bg-[var(--danger-soft)] text-[var(--danger)]",
      glow: "bg-[var(--danger)]",
    },
    info: {
      icon: "bg-[var(--info-soft)] text-[var(--info)]",
      glow: "bg-[var(--info)]",
    },
  };

  const toneStyle = tones[tone] || tones.primary;

  return (
    <motion.article
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="group relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4 shadow-[var(--shadow-sm)] transition-colors duration-200 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-md)] sm:p-5"
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full opacity-[0.06] blur-xl transition-opacity duration-300 group-hover:opacity-[0.12] ${toneStyle.glow}`}
      />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {label}
          </p>
          <p className="mt-2 font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
            {value}
          </p>
        </div>

        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${toneStyle.icon}`}
          >
            <Icon size={18} strokeWidth={2} />
          </div>
        )}
      </div>

      {detail && (
        <p className="mt-3 text-xs font-medium text-[var(--text-muted)]">
          {detail}
        </p>
      )}
    </motion.article>
  );
}
