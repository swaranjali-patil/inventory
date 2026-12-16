import { useEffect, useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, Search } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { formatDateTime } from '../../lib/format';

interface Movement {
  _id: string;
  productSku: string;
  productName: string;
  movementType: string;
  quantityBefore: number;
  quantityChanged: number;
  quantityAfter: number;
  employeeId: string;
  employeeName: string;
  referenceNumber?: string;
  createdAt: string;
}

export function InventoryHistoryPage() {
  const [items, setItems] = useState<Movement[]>([]);
  const [search, setSearch] = useState('');
  const [movementType, setMovementType] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      limit: '40',
      ...(search ? { search } : {}),
      ...(movementType !== 'all' ? { movementType } : {}),
    });
    const t = setTimeout(() => {
      apiRequest<{ items: Movement[] }>(`/products/movements?${params}`)
        .then((res) => setItems(res.items))
        .catch(console.error)
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [search, movementType]);

  const stockInUnits = items
    .filter((item) => item.quantityChanged > 0)
    .reduce((total, item) => total + item.quantityChanged, 0);
  const stockOutUnits = items
    .filter((item) => item.quantityChanged < 0)
    .reduce((total, item) => total + Math.abs(item.quantityChanged), 0);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Stock In / Out</h2>
        <p className="text-sm text-slate-500">
          Review incoming stock and stock deducted by sales in one place.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex items-center gap-4 rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <ArrowDownToLine className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Stock In</p>
            <p className="text-2xl font-bold text-slate-900">
              {stockInUnits.toLocaleString()} {stockInUnits === 1 ? 'unit' : 'units'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-2xl border border-rose-100 bg-white p-5 shadow-xs">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
            <ArrowUpFromLine className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Stock Out</p>
            <p className="text-2xl font-bold text-slate-900">
              {stockOutUnits.toLocaleString()} {stockOutUnits === 1 ? 'unit' : 'units'}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search product, SKU, or reference..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <select
          value={movementType}
          onChange={(e) => setMovementType(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white"
        >
          <option value="all">All Stock Movements</option>
          <option value="manual_stock_in">Manual Stock In</option>
          <option value="excel_stock_in">Excel Stock In</option>
          <option value="sale_stock_out">Sales Stock Out</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-xs font-semibold uppercase text-slate-500">
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Direction / Type</th>
                <th className="px-4 py-3 text-right">Before</th>
                <th className="px-4 py-3 text-right">Change</th>
                <th className="px-4 py-3 text-right">After</th>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    Loading audit log...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    No stock movements found.
                  </td>
                </tr>
              ) : (
                items.map((m) => (
                  <tr key={m._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{m.productName}</p>
                      <p className="text-xs text-slate-500">{m.productSku}</p>
                    </td>
                    <td className="px-4 py-3 capitalize text-slate-700">
                      <span
                        className={`mb-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          m.quantityChanged >= 0
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {m.quantityChanged >= 0 ? 'Stock In' : 'Stock Out'}
                      </span>
                      <p className="text-xs text-slate-500">{m.movementType.replace(/_/g, ' ')}</p>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">{m.quantityBefore}</td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`font-bold ${
                          m.quantityChanged >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {m.quantityChanged >= 0 ? `+${m.quantityChanged}` : m.quantityChanged}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {m.quantityAfter}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{m.employeeName}</td>
                    <td className="px-4 py-3 text-right text-slate-500">
                      {formatDateTime(m.createdAt)}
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
