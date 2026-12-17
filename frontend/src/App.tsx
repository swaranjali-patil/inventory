import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import { AppLayout } from './components/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { EmployeesPage } from './pages/admin/EmployeesPage';
import { AdminAttendancePage } from './pages/admin/AdminAttendancePage';
import { LocationSettingsPage } from './pages/admin/LocationSettingsPage';
import { AdminSalesPage } from './pages/admin/AdminSalesPage';
import { PerformancePage } from './pages/admin/PerformancePage';
import { AdminSalaryPage } from './pages/admin/AdminSalaryPage';
import { InventoryHistoryPage } from './pages/admin/InventoryHistoryPage';
import { EmployeeDashboard } from './pages/employee/EmployeeDashboard';
import { EmployeeAttendancePage } from './pages/employee/EmployeeAttendancePage';
import { EmployeeSalaryPage } from './pages/employee/EmployeeSalaryPage';
import { CreateSalePage } from './pages/employee/CreateSalePage';
import { MySalesPage } from './pages/employee/MySalesPage';
import { ProductsPage } from './pages/shared/ProductsPage';
import { ManualStockInPage } from './pages/shared/ManualStockInPage';
import { ExcelImportPage } from './pages/shared/ExcelImportPage';

function RequireRole({ role, children }: { role: 'admin' | 'employee'; children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading workspace...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) {
    return <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/employee/dashboard'} replace />;
  }
  return <>{children}</>;
}

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/employee/dashboard'} replace />;
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<RootRedirect />} />
            <Route
              path="/admin"
              element={
                <RequireRole role="admin">
                  <AppLayout />
                </RequireRole>
              }
            >
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="employees" element={<EmployeesPage />} />
              <Route path="attendance" element={<AdminAttendancePage />} />
              <Route path="location" element={<LocationSettingsPage />} />
              <Route path="products" element={<ProductsPage />} />
              <Route path="stock-in" element={<ManualStockInPage />} />
              <Route path="excel-import" element={<ExcelImportPage />} />
              <Route path="sales" element={<AdminSalesPage />} />
              <Route path="performance" element={<PerformancePage />} />
              <Route path="salary" element={<AdminSalaryPage />} />
              <Route path="inventory-history" element={<InventoryHistoryPage />} />
            </Route>
            <Route
              path="/employee"
              element={
                <RequireRole role="employee">
                  <AppLayout />
                </RequireRole>
              }
            >
              <Route path="dashboard" element={<EmployeeDashboard />} />
              <Route path="attendance" element={<EmployeeAttendancePage />} />
              <Route path="salary" element={<EmployeeSalaryPage />} />
              <Route path="create-sale" element={<CreateSalePage />} />
              <Route path="my-sales" element={<MySalesPage />} />
              <Route path="stock-in" element={<ManualStockInPage />} />
              <Route path="excel-import" element={<ExcelImportPage />} />
              <Route path="products" element={<ProductsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
