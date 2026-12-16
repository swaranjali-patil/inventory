import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  UserX,
  Package,
  Boxes,
  ShoppingCart,
  IndianRupee,
  AlertTriangle,
  TrendingUp,
  PackagePlus,
  History,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { apiRequest, isDemoOnlyMode } from '../../lib/api';
import { formatCurrency, formatDateTime } from '../../lib/format';
import { KpiCard } from '../../components/KpiCard';

interface AdminDashboardData {
  kpis: {
    totalEmployees: number;
    activeEmployees: number;
    presentToday: number;
    absentToday: number;
    totalProducts: number;
    totalAvailableStock: number;
    totalSalesToday: number;
    todayRevenue: number;
    totalRevenue: number;
    lowStockCount: number;
  };
  salesTrend: Array<{ date: string; revenue: number; sales: number; units: number }>;
  lowStockProducts: Array<{
    _id: string;
    sku: string;
    name: string;
    availableQuantity: number;
    minStockLevel: number;
  }>;
  recentSales: Array<{
    _id: string;
    saleId: string;
    customerName: string;
    employeeName: string;
    totalUnits: number;
    totalAmount: number;
    saleDate: string;
  }>;
  recentAttendance: Array<{
    _id: string;
    employeeId: string;
    status: string;
    dateKey: string;
    employeeRef?: { fullName: string; designation: string };
    punchIn: { timestamp: string; distanceMeters: number };
  }>;
  topProducts: Array<{
    _id: string;
    productName: string;
    unitsSold: number;
    revenue: number;
  }>;
  employeePerformance: Array<{
    _id: string;
    employeeId: string;
    employeeName: string;
    totalSales: number;
    totalUnits: number;
    totalRevenue: number;
  }>;
}

export function AdminDashboard() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [range, setRange] = useState<'7d' | '30d' | '90d'>('7d');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<AdminDashboardData>(`/dashboard/admin?range=${range}`)
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [range]);

  if (loading && !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200" />
          ))}
        </div>
        <div className="h-80 bg-white rounded-2xl border border-slate-200" />
      </div>
    );
  }

  if (!data) return null;
  const { kpis } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Executive Dashboard</h2>
          <p className="text-sm text-slate-500">
            {isDemoOnlyMode
              ? 'Sample workforce, attendance, inventory & revenue metrics'
              : 'Live workforce, attendance, inventory & revenue metrics'}
          </p>
        </div>
        <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200 self-start">
          {(['7d', '30d', '90d'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                range === r ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {r === '7d' ? '7 Days' : r === '30d' ? '30 Days' : '90 Days'}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/admin/stock-in"
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
        >
          <PackagePlus className="h-4 w-4" />
          Record Stock In
        </Link>
        <Link
          to="/admin/inventory-history"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
        >
          <History className="h-4 w-4 text-teal-700" />
          View Stock In / Out
        </Link>
        <Link
          to="/admin/sales"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
        >
          <ShoppingCart className="h-4 w-4 text-teal-700" />
          View Sales
        </Link>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Employees"
          value={kpis.totalEmployees}
          subtitle={`${kpis.activeEmployees} Active`}
          icon={<Users className="w-5 h-5" />}
          accent="navy"
        />
        <KpiCard
          title="Present Today"
          value={kpis.presentToday}
          subtitle={`${kpis.absentToday} Absent / Not Punched`}
          icon={<UserCheck className="w-5 h-5" />}
          accent="emerald"
        />
        <KpiCard
          title="Total Products"
          value={kpis.totalProducts}
          subtitle={`${kpis.totalAvailableStock.toLocaleString()} Total Units`}
          icon={<Package className="w-5 h-5" />}
          accent="indigo"
        />
        <KpiCard
          title="Low Stock Alerts"
          value={kpis.lowStockCount}
          subtitle="Below minimum level"
          icon={<AlertTriangle className="w-5 h-5" />}
          accent={kpis.lowStockCount > 0 ? 'rose' : 'teal'}
        />
        <KpiCard
          title="Today's Sales"
          value={kpis.totalSalesToday}
          subtitle={formatCurrency(kpis.todayRevenue)}
          icon={<ShoppingCart className="w-5 h-5" />}
          accent="teal"
        />
        <KpiCard
          title="Total Revenue"
          value={formatCurrency(kpis.totalRevenue)}
          subtitle="All completed sales"
          icon={<IndianRupee className="w-5 h-5" />}
          accent="emerald"
        />
        <KpiCard
          title="Available Stock"
          value={kpis.totalAvailableStock.toLocaleString()}
          subtitle="Units across warehouse"
          icon={<Boxes className="w-5 h-5" />}
          accent="amber"
        />
        <KpiCard
          title="Absent Today"
          value={kpis.absentToday}
          subtitle="Active staff not punched in"
          icon={<UserX className="w-5 h-5" />}
          accent="rose"
        />
      </div>

      {/* Revenue Chart & Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-teal-600" />
                Revenue Trend
              </h3>
              <p className="text-xs text-slate-500">Daily completed sales revenue</p>
            </div>
          </div>
          <div className="h-72">
            {data.salesTrend.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No sales recorded in this period
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.salesTrend}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0d9488" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip
                    formatter={(val: unknown) => [formatCurrency(Number(val)), 'Revenue']}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#0d9488"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#revGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-4">Top Selling Products</h3>
          <div className="space-y-3">
            {data.topProducts.length === 0 ? (
              <p className="text-sm text-slate-400">No product sales yet.</p>
            ) : (
              data.topProducts.map((p) => (
                <div
                  key={p._id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{p.productName}</p>
                    <p className="text-xs text-slate-500">{p._id} • {p.unitsSold} units</p>
                  </div>
                  <span className="text-sm font-bold text-teal-700 shrink-0">
                    {formatCurrency(p.revenue)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Sales & Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-4">Recent Sales</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold uppercase text-slate-500 border-b border-slate-100">
                  <th className="pb-2.5">Customer</th>
                  <th className="pb-2.5">Employee</th>
                  <th className="pb-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentSales.map((s) => (
                  <tr key={s._id}>
                    <td className="py-2.5">
                      <p className="font-medium text-slate-900">{s.customerName}</p>
                      <p className="text-xs text-slate-400">{s.saleId}</p>
                    </td>
                    <td className="py-2.5 text-slate-600">{s.employeeName}</td>
                    <td className="py-2.5 text-right font-semibold text-slate-900">
                      {formatCurrency(s.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-4">Low Stock Alerts</h3>
          <div className="space-y-2.5">
            {data.lowStockProducts.length === 0 ? (
              <p className="text-sm text-emerald-600 font-medium">All products are above minimum stock levels.</p>
            ) : (
              data.lowStockProducts.map((p) => (
                <div
                  key={p._id}
                  className="flex items-center justify-between p-3 rounded-xl bg-rose-50/60 border border-rose-100"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{p.name}</p>
                    <p className="text-xs text-slate-500">{p.sku} • Min: {p.minStockLevel}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 text-xs font-bold shrink-0">
                    {p.availableQuantity} left
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Attendance */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <h3 className="text-base font-bold text-slate-900 mb-4">Recent Attendance Activity</h3>
        {data.recentAttendance.length === 0 ? (
          <p className="text-sm text-slate-400">No attendance punches recorded yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.recentAttendance.map((a) => (
              <div key={a._id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-900">
                    {a.employeeRef?.fullName || a.employeeId}
                  </p>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      a.status === 'punched_in'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {a.status === 'punched_in' ? 'Punched In' : 'Punched Out'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {formatDateTime(a.punchIn.timestamp)} • {a.punchIn.distanceMeters}m from office
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
