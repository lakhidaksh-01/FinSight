import {
  Pencil,
  Trash2,
  ArrowDownToLine,
  Wallet,
} from "lucide-react";
import Button from "../common/Button";
import EmptyState from "../common/EmptyState";
import { formatCurrency } from "../../utils/formatCurrency";
import { formatDate } from "../../utils/formatDate";

/*
 * IncomeTable
 * -----------
 * Desktop table + mobile card list for income.
 */
function IncomeTable({ incomes = [], onEdit, onDelete, loading = false }) {
  if (loading) {
    return (
      <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] shadow-[var(--shadow-sm)]">
        <div className="divide-y divide-[var(--border-subtle)]">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="flex items-center gap-4 px-5 py-4 sm:gap-6 sm:px-6">
              <div className="animate-shimmer h-10 w-10 shrink-0 rounded-xl" />
              <div className="flex-1 space-y-2">
                <div className="animate-shimmer h-4 w-44 rounded-lg" />
                <div className="animate-shimmer h-3 w-28 rounded-lg" />
              </div>
              <div className="animate-shimmer hidden h-4 w-24 rounded-lg sm:block" />
              <div className="animate-shimmer h-4 w-20 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!incomes.length) {
    return (
      <EmptyState
        icon={ArrowDownToLine}
        title="No income found"
        description="Your income records will appear here once you add your first income transaction."
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface)] shadow-[var(--shadow-sm)]">
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[760px]">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-raised)]">
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Income</th>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Source</th>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Date</th>
              <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Amount</th>
              <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Actions</th>
            </tr>
          </thead>
          <tbody>
            {incomes.map((income) => (
              <tr
                key={income._id || income.id}
                className="border-b border-[var(--border-subtle)] transition-colors last:border-b-0 hover:bg-[var(--surface-raised)]"
              >
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--success-soft)] text-[var(--success)]">
                      <Wallet size={18} />
                    </div>
                    <div>
                      <p className="font-medium text-[var(--text-primary)]">{income.description || "Income"}</p>
                      {income.source && (
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">{income.source}</p>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-3 py-1 text-xs font-medium text-[var(--text-muted)]">
                    {income.source || "Other"}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-[var(--text-muted)]">{formatDate(income.date)}</td>
                <td className="px-6 py-4 text-right">
                  <span className="font-semibold text-[var(--text-primary)] numeric">+{formatCurrency(income.amount)}</span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="small" icon={Pencil} onClick={() => onEdit?.(income)} aria-label="Edit income" />
                    <Button variant="ghost" size="small" icon={Trash2} onClick={() => onDelete?.(income)} className="text-[var(--danger)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]" aria-label="Delete income" />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="divide-y divide-[var(--border-subtle)] md:hidden">
        {incomes.map((income) => (
          <div key={income._id || income.id} className="p-4 transition-colors hover:bg-[var(--surface-raised)]">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--success-soft)] text-[var(--success)]">
                  <Wallet size={18} />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-medium text-[var(--text-primary)]">{income.description || "Income"}</p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">{formatDate(income.date)}</p>
                </div>
              </div>
              <p className="shrink-0 font-semibold text-[var(--success)]">+{formatCurrency(income.amount)}</p>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <span className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-3 py-1 text-xs font-medium text-[var(--text-muted)]">
                {income.source || "Other"}
              </span>
              <div className="flex gap-1">
                <Button variant="ghost" size="small" icon={Pencil} onClick={() => onEdit?.(income)} aria-label="Edit income" />
                <Button variant="ghost" size="small" icon={Trash2} onClick={() => onDelete?.(income)} aria-label="Delete income" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default IncomeTable;
