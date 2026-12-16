import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingCart,
  IndianRupee,
  Package,
  Clock,
  Boxes,
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  Search,
  PackagePlus,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { formatCurrency, formatDateTime, formatTime } from '../../lib/format';
import { KpiCard } from '../../components/KpiCard';
import { useAuth } from '../../context/AuthContext';

interface EmployeeDashboardData {
  kpis: {
    todaySalesCount: number;
    todayUnitsSold: number;
    todayRevenue: number;
    totalSalesCount: number;
    totalUnitsSold: number;
    totalRevenue: number;
    stockActivitiesCount: number;
    attendanceStatus: string;
  };
  todayAttendance: {
    status: string;
    punchIn: { timestamp: string };
    punchOut?: { timestamp: string };
  } | null;
  productWiseSold: Array<{
    _id: string;
    productName: string;
    quantitySold: number;
    revenue: number;
  }>;
  recentSales: Array<{
    _id: string;
    saleId: string;
    customerName: string;
    totalUnits: number;
    totalAmount: number;
    saleDate: string;
  }>;
  stockActivities: Array<{
    _id: string;
    productSku: string;
    productName: string;
    movementType: string;
    quantityChanged: number;
    createdAt: string;
  }>;
}

export function EmployeeDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<EmployeeDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<EmployeeDashboardData>('/dashboard/employee')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading && !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) return null;
  const { kpis } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Welcome, {user?.fullName}</h2>
          <p className="text-sm text-slate-500">
            Employee ID: {user?.employeeId || '—'} • Personal Sales & Attendance Overview
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/employee/attendance"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
          >
            <Clock className="w-4 h-4" />
            {kpis.attendanceStatus === 'punched_in'
              ? 'Punch Out'
              : kpis.attendanceStatus === 'punched_out'
              ? 'View Attendance'
              : 'Punch In'}
          </Link>
          <Link
            to="/employee/create-sale"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 transition-colors"
          >
            <ShoppingCart className="w-4 h-4" />
            New Sale
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Today's Sales"
          value={`${kpis.todayUnitsSold} Units`}
          subtitle={`${kpis.todaySalesCount} orders • ${formatCurrency(kpis.todayRevenue)}`}
          icon={<ShoppingCart className="w-5 h-5" />}
          accent="teal"
        />
        <KpiCard
          title="Total Revenue"
          value={formatCurrency(kpis.totalRevenue)}
          subtitle={`${kpis.totalSalesCount} total sales`}
          icon={<IndianRupee className="w-5 h-5" />}
          accent="emerald"
        />
        <KpiCard
          title="Products Sold"
          value={kpis.totalUnitsSold}
          subtitle="Cumulative units sold"
          icon={<Package className="w-5 h-5" />}
          accent="indigo"
        />
        <KpiCard
          title="Attendance Today"
          value={
            kpis.attendanceStatus === 'punched_in'
              ? 'Punched In'
              : kpis.attendanceStatus === 'punched_out'
              ? 'Completed'
              : 'Not Punched'
          }
          subtitle={
            data.todayAttendance?.punchOut
              ? `Out at ${formatTime(data.todayAttendance.punchOut.timestamp)}`
              : data.todayAttendance?.punchIn
              ? `In at ${formatTime(data.todayAttendance.punchIn.timestamp)}`
              : 'No attendance recorded yet'
          }
          icon={<CheckCircle2 className="w-5 h-5" />}
          accent={kpis.attendanceStatus === 'punched_in' ? 'emerald' : 'amber'}
        />
      </div>

      <section className="space-y-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">Quick Actions</h3>
          <p className="text-sm text-slate-500">Get to common tasks in one click.</p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Link
            to="/employee/products"
            className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-teal-300 hover:bg-teal-50/40"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <Search className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-slate-900">Browse Products</span>
              <span className="block text-xs text-slate-500">Check stock and prices</span>
            </span>
            <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            to="/employee/my-sales"
            className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-teal-300 hover:bg-teal-50/40"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <ShoppingCart className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-slate-900">My Sales</span>
              <span className="block text-xs text-slate-500">Review customer orders</span>
            </span>
            <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            to="/employee/stock-in"
            className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-teal-300 hover:bg-teal-50/40"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <PackagePlus className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-slate-900">Stock In</span>
              <span className="block text-xs text-slate-500">Record incoming products</span>
            </span>
            <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            to="/employee/excel-import"
            className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-teal-300 hover:bg-teal-50/40"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <FileSpreadsheet className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-slate-900">Bulk Stock-In</span>
              <span className="block text-xs text-slate-500">View Excel import activity</span>
            </span>
            <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900">Products Sold by Me</h3>
            <Link to="/employee/my-sales" className="text-xs font-semibold text-teal-600 hover:underline flex items-center gap-1">
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {data.productWiseSold.length === 0 ? (
            <p className="text-sm text-slate-400">No sales recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.productWiseSold.map((p) => (
                <div
                  key={p._id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{p.productName}</p>
                    <p className="text-xs text-slate-500">{p._id} • {p.quantitySold} Units</p>
                  </div>
                  <span className="text-sm font-bold text-teal-700 shrink-0">
                    {formatCurrency(p.revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-4">Recent Customer Transactions</h3>
          {data.recentSales.length === 0 ? (
            <p className="text-sm text-slate-400">No customer transactions yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs font-semibold uppercase text-slate-500 border-b border-slate-100">
                    <th className="pb-2">Customer</th>
                    <th className="pb-2">Units</th>
                    <th className="pb-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.recentSales.map((s) => (
                    <tr key={s._id}>
                      <td className="py-2.5">
                        <p className="font-medium text-slate-900">{s.customerName}</p>
                        <p className="text-xs text-slate-400">{formatDateTime(s.saleDate)}</p>
                      </td>
                      <td className="py-2.5 text-slate-600">{s.totalUnits}</td>
                      <td className="py-2.5 text-right font-semibold text-slate-900">
                        {formatCurrency(s.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <Boxes className="w-4 h-4 text-teal-600" />
          <h3 className="text-base font-bold text-slate-900">My Recent Stock Activities</h3>
        </div>
        {data.stockActivities.length === 0 ? (
          <p className="text-sm text-slate-400">No stock movements recorded yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {data.stockActivities.map((m) => (
              <div key={m._id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/50">
                <p className="text-sm font-semibold text-slate-900 truncate">{m.productName}</p>
                <p className="text-xs text-slate-500 mt-0.5">{m.productSku}</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600 capitalize">
                    {m.movementType.replace(/_/g, ' ')}
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      m.quantityChanged >= 0 ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {m.quantityChanged >= 0 ? `+${m.quantityChanged}` : m.quantityChanged}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
