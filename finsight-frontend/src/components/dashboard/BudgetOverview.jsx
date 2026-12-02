import { ArrowRight, WalletCards } from "lucide-react";
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { formatCurrency } from "../../utils/formatCurrency";

/*
 * BudgetOverview
 * ---------------
 * Quick overview of active budgets on the dashboard.
 */
function BudgetOverview({ budgets = [] }) {
  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 shadow-[var(--shadow-sm)] sm:p-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <WalletCards size={18} strokeWidth={1.9} />
          </div>
          <div>
            <h3 className="font-display text-base font-bold tracking-tight text-[var(--text-primary)]">
              Budget Overview
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Track your monthly spending limits
            </p>
          </div>
        </div>

        <Link
          to="/app/budgets"
          className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-strong)]"
        >
          View all
          <ArrowRight size={14} />
        </Link>
      </div>

      <div className="mt-6 space-y-4">
        {budgets.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--surface-raised)]/60 px-5 py-8 text-center">
            <p className="text-sm font-semibold text-[var(--text-secondary)]">
              No budgets created yet
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Create a budget to start tracking your spending.
            </p>
          </div>
        ) : (
          budgets.slice(0, 4).map((budget, index) => {
            const amount = Number(budget.amount || 0);
            const spent = Number(budget.spent || 0);
            const percentage =
              amount > 0 ? Math.round((spent / amount) * 100) : 0;
            const isOverBudget = spent > amount;

            return (
              <div key={budget._id || budget.id || budget.category}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {budget.category}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] tabular-nums">
                      {formatCurrency(spent)} of {formatCurrency(amount)}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                      isOverBudget
                        ? "bg-[var(--danger-soft)] text-[var(--danger)]"
                        : "bg-[var(--surface-raised)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {percentage}%
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-raised)]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(percentage, 100)}%` }}
                    transition={{
                      duration: 0.6,
                      delay: index * 0.06,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className={`h-full rounded-full ${
                      isOverBudget
                        ? "bg-[var(--danger)]"
                        : "bg-[image:var(--gradient-primary)]"
                    }`}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default BudgetOverview;
