import { useEffect, useState } from 'react';
import { CalendarDays, IndianRupee, RefreshCw, Users } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { formatCurrency } from '../../lib/format';
import { PAYABLE_DAYS, type SalaryRecord } from '../../lib/salary';
import { useToast } from '../../components/Toast';

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

export function AdminSalaryPage() {
  const { showToast } = useToast();
  const [month, setMonth] = useState(currentMonth());
  const [records, setRecords] = useState<SalaryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const loadSalary = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ items: SalaryRecord[] }>(`/salary?month=${month}`);
      setRecords(res.items);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load salary', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSalary();
  }, [month]);

  const generateSalary = async () => {
    setGenerating(true);
    try {
      const res = await apiRequest<{ items: SalaryRecord[] }>(`/salary/generate?month=${month}`, {
        method: 'POST',
        body: JSON.stringify({ month }),
      });
      setRecords(res.items);
      showToast(`Salary generated for ${month}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Salary generation failed', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const totalPayout = records.reduce((sum, record) => sum + record.netSalary, 0);
  const totalDeductions = records.reduce((sum, record) => sum + record.deduction, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Salary Generation</h2>
          <p className="text-sm text-slate-500">
            Full day: 9:00 AM–6:00 PM • Half day: 9:00 AM–4:00 PM
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white sm:w-auto"
          />
          <button
            type="button"
            disabled={generating}
            onClick={generateSalary}
            className="inline-flex w-full items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 sm:w-auto"
          >
            <RefreshCw className={`w-4 h-4 ${generating ? 'animate-spin' : ''}`} />
            Generate
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold uppercase text-slate-400">Employees</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-teal-600" /> {records.length}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold uppercase text-slate-400">Total Payout</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{formatCurrency(totalPayout)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold uppercase text-slate-400">Deductions</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{formatCurrency(totalDeductions)}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-start gap-3">
          <CalendarDays className="w-5 h-5 text-teal-600 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-slate-900">30-day salary rule</p>
            <p className="text-xs text-slate-500 mt-1">
              {PAYABLE_DAYS} payable days = full salary. A half day counts as 0.5 day. One absence
              removes one daily payment.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-xs uppercase text-slate-500">
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Full</th>
                <th className="px-4 py-3">Half</th>
                <th className="px-4 py-3">Absent</th>
                <th className="px-4 py-3">Payable Units</th>
                <th className="px-4 py-3 text-right">Deduction</th>
                <th className="px-4 py-3 text-right">Net Salary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">Loading salary...</td></tr>
              ) : records.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">No salary generated.</td></tr>
              ) : records.map((record) => (
                <tr key={record._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{record.fullName}</p>
                    <p className="text-xs text-slate-500">{record.employeeId}</p>
                  </td>
                  <td className="px-4 py-3">{record.fullDays}</td>
                  <td className="px-4 py-3">{record.halfDays}</td>
                  <td className="px-4 py-3">{record.absentDays}</td>
                  <td className="px-4 py-3">{record.payableUnits}</td>
                  <td className="px-4 py-3 text-right text-rose-600">{formatCurrency(record.deduction)}</td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">
                    <span className="inline-flex items-center gap-1">
                      <IndianRupee className="w-4 h-4 text-teal-600" />
                      {formatCurrency(record.netSalary)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
