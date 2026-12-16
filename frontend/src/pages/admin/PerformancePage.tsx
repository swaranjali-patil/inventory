import { useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api';
import { formatCurrency } from '../../lib/format';

interface PerformanceRow {
  _id: string;
  employeeId: string;
  fullName: string;
  designation: string;
  status: string;
  presentDays: number;
  absentDays: number;
  attendancePercentage: number;
  totalSales: number;
  totalProductsSold: number;
  totalRevenue: number;
  customersServed: number;
}

export function PerformancePage() {
  const [rows, setRows] = useState<PerformanceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'totalRevenue' | 'totalProductsSold'>('totalRevenue');

  useEffect(() => {
    setLoading(true);
    apiRequest<{ report: PerformanceRow[] }>('/dashboard/performance')
      .then((res) => setRows(res.report))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const sorted = [...rows].sort((a, b) => b[sortBy] - a[sortBy]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Employee Performance Reports</h2>
          <p className="text-sm text-slate-500">Last 30 days attendance & sales attribution</p>
        </div>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'totalRevenue' | 'totalProductsSold')}
          className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white self-start"
        >
          <option value="totalRevenue">Sort by Revenue</option>
          <option value="totalProductsSold">Sort by Units Sold</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold uppercase text-slate-500">
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3 text-right">Present / Absent</th>
                <th className="px-4 py-3 text-right">Attendance %</th>
                <th className="px-4 py-3 text-right">Sales</th>
                <th className="px-4 py-3 text-right">Units Sold</th>
                <th className="px-4 py-3 text-right">Customers</th>
                <th className="px-4 py-3 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    Loading performance report...
                  </td>
                </tr>
              ) : (
                sorted.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{r.fullName}</p>
                      <p className="text-xs text-slate-500">
                        {r.employeeId} • {r.designation}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">
                      {r.presentDays} / {r.absentDays}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-800">
                      {r.attendancePercentage}%
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">{r.totalSales}</td>
                    <td className="px-4 py-3 text-right text-slate-700">{r.totalProductsSold}</td>
                    <td className="px-4 py-3 text-right text-slate-700">{r.customersServed}</td>
                    <td className="px-4 py-3 text-right font-bold text-teal-700">
                      {formatCurrency(r.totalRevenue)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
