import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { formatCurrency, formatDateTime } from '../../lib/format';

interface Sale {
  _id: string;
  saleId: string;
  customerName: string;
  customerMobile: string;
  employeeId: string;
  employeeName: string;
  totalUnits: number;
  totalAmount: number;
  saleDate: string;
}

export function AdminSalesPage() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => {
      apiRequest<{ items: Sale[] }>(`/sales/all?search=${encodeURIComponent(search)}&limit=50`)
        .then((res) => setSales(res.items))
        .catch(console.error)
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [search]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Sales Management</h2>
        <p className="text-sm text-slate-500">
          Sales recorded by employees reduce inventory and appear as stock-out movements.
        </p>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200/80">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Sale ID, customer, or employee..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold uppercase text-slate-500">
                <th className="px-4 py-3">Sale ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3 text-right">Units</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    Loading sales...
                  </td>
                </tr>
              ) : sales.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    No sales found.
                  </td>
                </tr>
              ) : (
                sales.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-teal-700">{s.saleId}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{s.customerName}</p>
                      <p className="text-xs text-slate-500">{s.customerMobile}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-slate-800">{s.employeeName}</p>
                      <p className="text-xs text-slate-400">{s.employeeId}</p>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">{s.totalUnits}</td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">
                      {formatCurrency(s.totalAmount)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-500">
                      {formatDateTime(s.saleDate)}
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
