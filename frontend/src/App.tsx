import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import { LoginPage } from './pages/LoginPage';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading workspace...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  return <Navigate to={user ? '/demo' : '/login'} replace />;
}

function DemoHome() {
  const { user, logout } = useAuth();
  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">Demo sign-in successful</h1>
        <p className="mt-3 text-slate-600">
          Welcome, {user?.fullName}. Database-backed workspace features are disabled in this demo.
        </p>
        <p className="mt-2 text-sm text-slate-500">
          Your {user?.role} account is active. Sign out when you are finished.
        </p>
        <button
          type="button"
          onClick={logout}
          className="mt-6 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Sign Out
        </button>
      </section>
    </main>
  );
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
              path="/demo"
              element={
                <RequireAuth>
                  <DemoHome />
                </RequireAuth>
              }
            />
            <Route path="/admin/*" element={<Navigate to="/demo" replace />} />
            <Route path="/employee/*" element={<Navigate to="/demo" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
