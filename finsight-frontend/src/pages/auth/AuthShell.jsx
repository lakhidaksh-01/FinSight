import { ArrowLeft, Wallet } from "lucide-react";
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../constants/app";

export default function AuthShell({ title, subtitle, children }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--canvas)] px-4 py-10 sm:px-6">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-[15%] -top-[15%] h-[55%] w-[55%] rounded-full bg-[var(--accent-glass)] blur-[120px]" />
        <div className="absolute -bottom-[15%] -right-[15%] h-[55%] w-[55%] rounded-full bg-[var(--secondary-soft)] opacity-70 blur-[120px]" />
      </div>

      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-[440px]"
      >
        <Link
          to={ROUTES.LANDING}
          className="group mb-7 inline-flex items-center gap-3 text-[var(--text-primary)]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[image:var(--gradient-primary)] text-white shadow-[var(--shadow-md)] transition-transform duration-200 group-hover:scale-105">
            <Wallet size={20} strokeWidth={2.1} />
          </span>
          <div>
            <span className="font-display text-lg font-bold tracking-tight">
              FinSight
            </span>
          </div>
        </Link>

        <div className="relative rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 shadow-[var(--shadow-lg)] sm:p-8">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-[26px]">
            {title}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">
            {subtitle}
          </p>
          <div className="mt-7">{children}</div>
        </div>

        <Link
          to={ROUTES.LANDING}
          className="mt-6 inline-flex items-center gap-2 text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
        >
          <ArrowLeft size={14} /> Back to FinSight
        </Link>
      </motion.section>
    </main>
  );
}
