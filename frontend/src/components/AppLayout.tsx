import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Clock,
  MapPin,
  Package,
  PackagePlus,
  FileSpreadsheet,
  ShoppingCart,
  BarChart3,
  History,
  LogOut,
  Menu,
  X,
  Building2,
  Search,
  IndianRupee,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isDemoOnlyMode } from '../lib/api';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

const adminNav: NavItem[] = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { to: '/admin/employees', label: 'Employees', icon: <Users className="w-4 h-4" /> },
  { to: '/admin/attendance', label: 'Attendance', icon: <Clock className="w-4 h-4" /> },
  { to: '/admin/location', label: 'Location Settings', icon: <MapPin className="w-4 h-4" /> },
  { to: '/admin/products', label: 'Products & Stock', icon: <Package className="w-4 h-4" /> },
  { to: '/admin/stock-in', label: 'Stock In', icon: <PackagePlus className="w-4 h-4" /> },
  { to: '/admin/excel-import', label: 'Excel Import', icon: <FileSpreadsheet className="w-4 h-4" /> },
  { to: '/admin/sales', label: 'Sales Management', icon: <ShoppingCart className="w-4 h-4" /> },
  { to: '/admin/performance', label: 'Performance', icon: <BarChart3 className="w-4 h-4" /> },
  { to: '/admin/salary', label: 'Salary Generation', icon: <IndianRupee className="w-4 h-4" /> },
  { to: '/admin/inventory-history', label: 'Stock In / Out', icon: <History className="w-4 h-4" /> },
];

const employeeNav: NavItem[] = [
  { to: '/employee/dashboard', label: 'My Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { to: '/employee/attendance', label: 'Attendance', icon: <Clock className="w-4 h-4" /> },
  { to: '/employee/salary', label: 'My Salary', icon: <IndianRupee className="w-4 h-4" /> },
  { to: '/employee/create-sale', label: 'Create Sale', icon: <ShoppingCart className="w-4 h-4" /> },
  { to: '/employee/my-sales', label: 'My Sales', icon: <BarChart3 className="w-4 h-4" /> },
  { to: '/employee/products', label: 'Browse Products', icon: <Search className="w-4 h-4" /> },
  { to: '/employee/stock-in', label: 'Stock In', icon: <PackagePlus className="w-4 h-4" /> },
  { to: '/employee/excel-import', label: 'Bulk Stock-In', icon: <FileSpreadsheet className="w-4 h-4" /> },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = user?.role === 'admin' ? adminNav : employeeNav;
  const mobileNavItems =
    user?.role === 'admin'
      ? adminNav.filter((item) =>
          ['/admin/dashboard', '/admin/employees', '/admin/attendance', '/admin/salary'].includes(
            item.to
          )
        )
      : employeeNav.filter((item) =>
          [
            '/employee/dashboard',
            '/employee/attendance',
            '/employee/salary',
            '/employee/create-sale',
          ].includes(item.to)
        );

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-slate-900 text-slate-200">
      <div className="flex items-center gap-3 px-5 h-16 border-b border-slate-800 shrink-0">
        <div className="w-9 h-9 rounded-xl bg-teal-500 flex items-center justify-center text-white font-bold shadow-sm">
          <Building2 className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold text-white truncate">WorkForce Pro</p>
          <p className="text-[11px] text-teal-400 font-medium uppercase tracking-wider">
            {user?.role === 'admin' ? 'Admin Console' : 'Employee Portal'}
          </p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            {item.icon}
            <span className="truncate">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-800 shrink-0">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-300 hover:bg-rose-500/10 hover:text-rose-200 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[80vw] h-full z-10">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white z-20"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm sm:text-base font-semibold text-slate-800 truncate">
              <span className="sm:hidden">WorkForce Pro</span>
              <span className="hidden sm:inline">Smart Workforce, Attendance & Inventory</span>
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-slate-900 leading-tight">{user?.fullName}</p>
              <p className="text-xs text-slate-500">
                {user?.employeeId ? `${user.employeeId} • ` : ''}
                {user?.role === 'admin' ? 'Administrator' : 'Employee'}
              </p>
            </div>
            <div className="w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center text-sm font-bold">
              {user?.fullName?.charAt(0).toUpperCase() || 'U'}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 pb-24 sm:p-6 sm:pb-6 max-w-7xl w-full mx-auto">
          {isDemoOnlyMode && (
            <div
              role="status"
              className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
            >
              Sample data demo — changes are not saved. Connect a database to enable live updates.
            </div>
          )}
          <Outlet />
        </main>
      </div>

      <nav
        aria-label="Mobile navigation"
        className="mobile-bottom-nav fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-2 pt-2 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4">
          {mobileNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] font-semibold ${
                  isActive ? 'bg-teal-50 text-teal-700' : 'text-slate-500'
                }`
              }
            >
              {item.icon}
              <span className="max-w-full truncate">{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
