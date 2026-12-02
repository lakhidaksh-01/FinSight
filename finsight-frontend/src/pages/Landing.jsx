import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  ShieldCheck,
  WalletCards,
} from "lucide-react";
import { motion } from "motion/react";
import { Link, Navigate } from "react-router-dom";
import { AnimatedNumber } from "../components/common/MotionPrimitives";
import { ROUTES } from "../constants/app";
import { useAuth } from "../hooks/useAuth";

function Landing() {
  const { user, loading } = useAuth();

  if (!loading && user) return <Navigate to={ROUTES.DASHBOARD} replace />;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[var(--canvas)] text-[var(--text-primary)]">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-[18%] -top-[18%] h-[52%] w-[52%] rounded-full bg-[var(--accent-glass)] blur-[130px]" />
        <div className="absolute -bottom-[18%] -right-[18%] h-[52%] w-[52%] rounded-full bg-[var(--secondary-soft)] opacity-70 blur-[130px]" />
      </div>

      <header className="glass-surface sticky top-0 z-20 border-b border-[var(--border-subtle)]/70">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link
            to={ROUTES.LANDING}
            className="group flex items-center gap-3 font-display text-lg font-bold tracking-tight"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[image:var(--gradient-primary)] text-white shadow-[var(--shadow-sm)] transition-transform duration-200 group-hover:scale-105">
              <WalletCards size={18} strokeWidth={2.1} />
            </span>
            <span>FinSight</span>
          </Link>
          <nav className="flex items-center gap-3 sm:gap-5">
            <Link
              to={ROUTES.LOGIN}
              className="rounded-xl px-3 py-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)]"
            >
              Sign in
            </Link>
            <Link
              to={ROUTES.REGISTER}
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--text-on-accent)] shadow-[var(--shadow-sm)] transition-all hover:bg-[var(--accent-strong)] hover:shadow-[var(--shadow-md)]"
            >
              Create account
            </Link>
          </nav>
        </div>
      </header>

      <section className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-12 sm:px-8 lg:grid-cols-[0.92fr_1.08fr] lg:gap-14 lg:pb-28 lg:pt-20">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 max-w-xl"
        >
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] shadow-[var(--shadow-xs)]">
            <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
            A calmer way to manage money
          </p>
          <h1 className="font-display max-w-[640px] text-[clamp(2.75rem,6.5vw,5rem)] font-extrabold leading-[1.03] tracking-[-0.035em] text-[var(--text-primary)]">
            Your money,
            <br />
            <span className="bg-[image:var(--gradient-primary)] bg-clip-text text-transparent">
              in better focus.
            </span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            See where it goes, plan what matters, and make your next financial
            decision with confidence.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to={ROUTES.REGISTER}
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--text-on-accent)] shadow-[var(--shadow-md)] transition-all hover:-translate-y-0.5 hover:bg-[var(--accent-strong)] hover:shadow-[var(--shadow-lg)]"
            >
              Start tracking <ArrowRight size={17} />
            </Link>
            <Link
              to={ROUTES.LOGIN}
              className="inline-flex h-12 items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-6 text-sm font-semibold text-[var(--text-primary)] shadow-[var(--shadow-xs)] transition-all hover:border-[var(--border-strong)] hover:bg-[var(--surface-raised)]"
            >
              Sign in
            </Link>
          </div>
          <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck size={15} className="text-[var(--accent)]" />
              Private to your account
            </span>
            <span className="inline-flex items-center gap-2">
              <BarChart3 size={15} className="text-[var(--accent)]" />
              Insights from your activity
            </span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 22, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto w-full max-w-[620px] lg:ml-auto"
        >
          <div className="absolute -inset-3 rounded-[28px] bg-[image:var(--gradient-primary)] opacity-25 blur-[64px]" />
          <div className="relative rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 shadow-[var(--shadow-lg)] sm:p-6">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Sample overview
                </p>
                <h2 className="mt-1 font-display text-lg font-bold tracking-tight text-[var(--text-primary)]">
                  Sample month
                </h2>
              </div>
              <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
                Monthly
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 py-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[var(--border-subtle)]/70 bg-[var(--surface-raised)] p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Income
                </p>
                <p className="mt-2 font-display text-lg font-bold tracking-tight text-[var(--text-primary)]">
                  <AnimatedNumber
                    value={84500}
                    formatter={(v) => `₹${Math.round(v).toLocaleString("en-IN")}`}
                  />
                </p>
                <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[var(--success)]">
                  <ArrowUpRight size={13} /> 8.2%
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--border-subtle)]/70 bg-[var(--surface-raised)] p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Expenses
                </p>
                <p className="mt-2 font-display text-lg font-bold tracking-tight text-[var(--text-primary)]">
                  <AnimatedNumber
                    value={52240}
                    formatter={(v) => `₹${Math.round(v).toLocaleString("en-IN")}`}
                  />
                </p>
                <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)]">
                  <ArrowDownRight size={13} /> 3.1%
                </p>
              </div>
              <div className="col-span-2 rounded-2xl border border-[var(--border-subtle)]/70 bg-[var(--surface-raised)] p-3.5 sm:col-span-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Saved
                </p>
                <p className="mt-2 font-display text-lg font-bold tracking-tight text-[var(--accent)]">
                  <AnimatedNumber
                    value={32260}
                    formatter={(v) => `₹${Math.round(v).toLocaleString("en-IN")}`}
                  />
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  38% of income
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)]/70 bg-[var(--surface-raised)] p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    Cash flow
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    Income and expenses over time
                  </p>
                </div>
                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                  Last 6 months
                </span>
              </div>
              <div className="mt-5 flex h-32 items-end gap-2 border-b border-l border-[var(--border-subtle)] px-2 sm:gap-3">
                {[48, 65, 52, 79, 68, 92].map((height, index) => (
                  <div
                    key={index}
                    className="relative flex h-full flex-1 items-end gap-1"
                  >
                    <motion.span
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{
                        duration: 0.45,
                        delay: 0.2 + index * 0.05,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="w-1/2 origin-bottom rounded-t-md bg-[var(--success)]/75"
                      style={{ height: `${height}%` }}
                    />
                    <motion.span
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{
                        duration: 0.45,
                        delay: 0.24 + index * 0.05,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="w-1/2 origin-bottom rounded-t-md bg-[var(--warning)]/70"
                      style={{ height: `${Math.max(height * 0.57, 18)}%` }}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-3 flex gap-5 text-[11px] font-medium text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[var(--success)]" />
                  Income
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[var(--warning)]" />
                  Expenses
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      <section className="border-t border-[var(--border-subtle)] bg-[var(--surface)]/70">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:grid-cols-3 sm:px-8">
          {[
            ["Track clearly", "Keep income and expenses organized in one place."],
            ["Plan ahead", "Set monthly budgets and measurable savings goals."],
            [
              "Learn from trends",
              "Use analytics and forecasts to spot what is changing.",
            ],
          ].map(([title, text], index) => (
            <article
              key={title}
              className="flex gap-4 border-b border-[var(--border-subtle)] pb-6 last:border-0 sm:border-b-0 sm:border-r sm:pb-0 sm:last:border-r-0"
            >
              <span className="pt-0.5 font-mono text-xs font-semibold text-[var(--accent)]">
                0{index + 1}
              </span>
              <div>
                <h2 className="font-display text-sm font-bold tracking-tight text-[var(--text-primary)]">
                  {title}
                </h2>
                <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-[var(--text-muted)]">
                  {text}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl items-center justify-between border-t border-[var(--border-subtle)] px-5 py-7 text-xs text-[var(--text-muted)] sm:px-8">
        <span>FinSight · Personal finance, with perspective.</span>
        <Link
          to={ROUTES.REGISTER}
          className="font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
        >
          Get started <ArrowRight size={13} className="ml-1 inline" />
        </Link>
      </footer>
    </main>
  );
}

export default Landing;
