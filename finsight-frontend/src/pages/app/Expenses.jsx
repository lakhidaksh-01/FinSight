import { useEffect, useState } from "react";
import { Plus, Receipt, Trash2, Wallet } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import Button from "../../components/common/Button";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import ErrorState from "../../components/common/ErrorState";
import MetricCard from "../../components/common/MetricCard";
import Modal from "../../components/common/Modal";
import {
  AnimatedNumber,
  StaggerContainer,
  StaggerItem,
} from "../../components/common/MotionPrimitives";
import ExpenseFilters from "../../components/expenses/ExpenseFilters";
import ExpenseForm from "../../components/expenses/ExpenseForm";
import ExpenseTable from "../../components/expenses/ExpenseTable";
import PageHeader from "../../components/layout/PageHeader";
import Breadcrumbs from "../../components/layout/Breadcrumbs";
import { useExpenses } from "../../hooks/useExpenses";
import { formatCurrency } from "../../utils/formatCurrency";
import Pagination from "../../components/common/Pagination";

export default function Expenses() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    expenses,
    filters,
    setFilters,
    resetFilters,
    pagination,
    setPage,
    loading,
    saving,
    error,
    refresh,
    createExpense,
    updateExpense,
    deleteExpense,
    deleteAllExpenses,
    summary,
  } = useExpenses();
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteAllOpen, setDeleteAllOpen] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (location.state?.search) {
      setFilters((previous) => ({ ...previous, search: location.state.search }));
      navigate(location.pathname, { replace: true, state: null });
    }
    if (location.state?.openForm === "expenses") {
      setEditing(false);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate, setFilters]);

  const save = async (values) => {
    setFormError("");
    try {
      if (editing) await updateExpense(editing.id || editing._id, values);
      else await createExpense(values);
      setEditing(null);
      toast.success(editing ? "Expense updated" : "Expense added");
    } catch (saveError) {
      setFormError(saveError.message || "Could not save this expense.");
    }
  };

  const remove = async () => {
    try {
      await deleteExpense(deleting.id || deleting._id);
      toast.success("Expense deleted");
      setDeleting(null);
    } catch (deleteError) {
      toast.error(deleteError.message || "Could not delete this expense.");
    }
  };

  const removeAll = async () => {
    try {
      await deleteAllExpenses();
      setDeleteAllOpen(false);
      toast.success("All expenses deleted");
    } catch (deleteError) {
      toast.error(deleteError.message || "Could not delete all expenses.");
    }
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Expenses" }]} />
      <PageHeader
        title="Expenses"
        eyebrow="Transactions"
        description="Record and review every rupee leaving your account."
        action={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="danger"
              icon={Trash2}
              disabled={!summary.count}
              onClick={() => setDeleteAllOpen(true)}
            >
              Delete all
            </Button>
            <Button icon={Plus} onClick={() => setEditing(false)}>
              Add expense
            </Button>
          </div>
        }
      />
      <StaggerContainer className="grid gap-4 sm:grid-cols-3">
        <StaggerItem>
          <MetricCard
            label="Filtered spending"
            value={
              <AnimatedNumber
                value={summary.total}
                formatter={(v) => formatCurrency(v)}
              />
            }
            detail={`${summary.count} matching transactions`}
            icon={Receipt}
            tone="warning"
          />
        </StaggerItem>
        <StaggerItem>
          <MetricCard
            label="This month"
            value={
              <AnimatedNumber
                value={summary.thisMonth}
                formatter={(v) => formatCurrency(v)}
              />
            }
            detail="Matching expenses this month"
            icon={Wallet}
            tone="primary"
          />
        </StaggerItem>
        <StaggerItem>
          <MetricCard
            label="Average transaction"
            value={
              <AnimatedNumber
                value={summary.average}
                formatter={(v) => formatCurrency(v)}
              />
            }
            detail={
              summary.topCategory
                ? `Top category: ${summary.topCategory.category}`
                : "No category data yet"
            }
            icon={Receipt}
            tone="info"
          />
        </StaggerItem>
      </StaggerContainer>

      <ExpenseFilters filters={filters} onChange={setFilters} onReset={resetFilters} />

      {error && <ErrorState message={error} onRetry={refresh} />}
      {!error && <ExpenseTable expenses={expenses} loading={loading} onEdit={setEditing} onDelete={setDeleting} />}
      {!loading && !error && <Pagination pagination={pagination} onPageChange={setPage} />}

      <Modal
        isOpen={editing !== null}
        onClose={() => {
          setEditing(null);
          setFormError("");
        }}
        title={editing ? "Edit expense" : "Add expense"}
        description="Changes are saved to your account."
      >
        {formError && (
          <p role="alert" className="mb-4 rounded-lg border border-[var(--danger)]/20 bg-[var(--danger-soft)] px-3 py-2.5 text-sm text-[var(--danger)]">
            {formError}
          </p>
        )}
        <ExpenseForm
          initialData={editing || null}
          onSubmit={save}
          onCancel={() => setEditing(null)}
          loading={saving}
        />
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        loading={saving}
        title="Delete this expense?"
        message="This transaction will be permanently removed from your account."
        confirmText="Delete expense"
      />
      <ConfirmDialog
        isOpen={deleteAllOpen}
        onClose={() => setDeleteAllOpen(false)}
        onConfirm={removeAll}
        loading={saving}
        title="Delete all expenses?"
        message="Every expense in your account will be permanently removed. This cannot be undone."
        confirmText="Delete all expenses"
      />
    </div>
  );
}
