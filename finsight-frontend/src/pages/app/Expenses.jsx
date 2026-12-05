import { useEffect, useRef, useState } from "react";
import { FileSpreadsheet, Plus, Receipt, Trash2, Wallet } from "lucide-react";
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
import { usePaytmStatementImport } from "../../hooks/usePaytmStatementImport";
import { formatCurrency } from "../../utils/formatCurrency";
import { formatDate } from "../../utils/formatDate";
import Pagination from "../../components/common/Pagination";

export default function Expenses() {
  const location = useLocation();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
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
  const [importOpen, setImportOpen] = useState(false);
  const [importRows, setImportRows] = useState([]);
  const [importError, setImportError] = useState("");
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
              variant="outline"
              icon={FileSpreadsheet}
              onClick={selectStatement}
            >
              Import Paytm Excel
            </Button>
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
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        onChange={handleStatementSelected}
        className="hidden"
        aria-label="Select Paytm Excel statement"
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
