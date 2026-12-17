import { useEffect, useState } from 'react';
import { CalendarDays, IndianRupee, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { formatCurrency } from '../../lib/format';
import { PAYABLE_DAYS, type SalaryRecord } from '../../lib/salary';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

export function EmployeeSalaryPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [month, setMonth] = useState(currentMonth());
  const [record, setRecord] = useState<SalaryRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<{ items: SalaryRecord[] }>(`/salary?month=${month}`)
      .then((res) => setRecord(res.items.find((item) => item.employeeId === user?.employeeId) || null))
      .catch((err) => showToast(err instanceof Error ? err.message : 'Failed to load salary', 'error'))
      .finally(() => setLoading(false));
  }, [month, user?.employeeId]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">My Salary</h2>
          <p className="text-sm text-slate-500">Salary calculated from your monthly attendance</p>
        </div>
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white self-start"
        />
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
          Loading salary...
        </div>
      ) : !record ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
          Salary has not been generated for this month.
        </div>
      ) : (
        <>
          <div className="rounded-2xl bg-slate-900 p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Net Salary</p>
                <p className="mt-2 text-3xl font-bold flex items-center gap-2">
                  <IndianRupee className="w-7 h-7 text-teal-400" />
                  {formatCurrency(record.netSalary)}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="w-4 h-4" /> Generated
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Full Days</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{record.fullDays}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Half Days</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{record.halfDays}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Absent Days</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{record.absentDays}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Payable Units</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{record.payableUnits}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-start gap-3">
              <CalendarDays className="w-5 h-5 text-teal-600 mt-0.5" />
              <div className="w-full">
                <p className="text-sm font-semibold text-slate-900">Salary breakdown</p>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-slate-500">Monthly Salary</p>
                    <p className="font-semibold text-slate-900">{formatCurrency(record.monthlySalary)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Daily Payment ({PAYABLE_DAYS} days)</p>
                    <p className="font-semibold text-slate-900">{formatCurrency(record.dailySalary)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Deduction</p>
                    <p className="font-semibold text-rose-600">{formatCurrency(record.deduction)}</p>
                  </div>
                </div>
                <p className="mt-4 text-xs text-slate-500">
                  9:00 AM–6:00 PM = 1 full day. 9:00 AM–4:00 PM = 0.5 day. One absence deducts
                  one daily payment.
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
