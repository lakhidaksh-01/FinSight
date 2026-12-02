import { useEffect, useState } from "react";
import { ArrowUpRight, Plus, Wallet } from "lucide-react";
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
import IncomeFilters from "../../components/income/IncomeFilters";
import IncomeForm from "../../components/income/IncomeForm";
import IncomeTable from "../../components/income/IncomeTable";
import PageHeader from "../../components/layout/PageHeader";
import Breadcrumbs from "../../components/layout/Breadcrumbs";
import { useIncome } from "../../hooks/useIncome";
import { formatCurrency } from "../../utils/formatCurrency";
import Pagination from "../../components/common/Pagination";

export default function Income() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    incomes,
    filters,
    setFilters,
    resetFilters,
    pagination,
    setPage,
    loading,
    saving,
    error,
    refresh,
    createIncome,
    updateIncome,
    deleteIncome,
    summary,
  } = useIncome();
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (location.state?.openForm === "income") {
      setEditing(false);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const save = async (values) => {
    setFormError("");
    try {
      if (editing) await updateIncome(editing.id || editing._id, values);
      else await createIncome(values);
      setEditing(null);
      toast.success(editing ? "Income updated" : "Income added");
    } catch (saveError) {
      setFormError(saveError.message || "Could not save this income record.");
    }
  };

  const remove = async () => {
    try {
      await deleteIncome(deleting.id || deleting._id);
      toast.success("Income deleted");
      setDeleting(null);
    } catch (deleteError) {
      toast.error(deleteError.message || "Could not delete this income record.");
    }
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Income" }]} />
      <PageHeader
        title="Income"
        eyebrow="Transactions"
        description="Track every source of income feeding your financial plan."
        action={
          <Button icon={Plus} onClick={() => setEditing(false)}>
            Add income
          </Button>
        }
      />
      <StaggerContainer className="grid gap-4 sm:grid-cols-3">
        <StaggerItem>
          <MetricCard
            label="Filtered income"
            value={
              <AnimatedNumber
                value={summary.total}
                formatter={(v) => formatCurrency(v)}
              />
            }
            detail={`${summary.count} matching records`}
            icon={Wallet}
            tone="success"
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
            detail="Matching income this month"
            icon={ArrowUpRight}
            tone="info"
          />
        </StaggerItem>
        <StaggerItem>
          <MetricCard
            label="Average record"
            value={
              <AnimatedNumber
                value={summary.average}
                formatter={(v) => formatCurrency(v)}
              />
            }
            detail={
              summary.topCategory
                ? `Top source: ${summary.topCategory.category}`
                : "No source data yet"
            }
            icon={Wallet}
            tone="warning"
          />
        </StaggerItem>
      </StaggerContainer>

      <IncomeFilters filters={filters} onChange={setFilters} onReset={resetFilters} />

      {error && <ErrorState message={error} onRetry={refresh} />}
      {!error && <IncomeTable incomes={incomes} loading={loading} onEdit={setEditing} onDelete={setDeleting} />}
      {!loading && !error && <Pagination pagination={pagination} onPageChange={setPage} />}

      <Modal
        isOpen={editing !== null}
        onClose={() => {
          setEditing(null);
          setFormError("");
        }}
        title={editing ? "Edit income" : "Add income"}
        description="Changes are saved to your account."
      >
        {formError && (
          <p role="alert" className="mb-4 rounded-lg border border-[var(--danger)]/20 bg-[var(--danger-soft)] px-3 py-2.5 text-sm text-[var(--danger)]">
            {formError}
          </p>
        )}
        <IncomeForm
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
        title="Delete this income record?"
        message="This record will be permanently removed from your account."
        confirmText="Delete income"
      />
    </div>
  );
}
