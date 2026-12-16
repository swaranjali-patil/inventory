import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest, getToken, isDemoOnlyMode, setToken } from '../lib/api';

export interface AuthUser {
  userId: string;
  email: string;
  role: 'admin' | 'employee';
  fullName: string;
  employeeRef?: string;
  employeeId?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const demoAccounts: Array<{ email: string; password: string; user: AuthUser }> = [
  {
    email: 'admin@workforce.demo',
    password: 'Admin@123',
    user: {
      userId: 'demo-admin',
      email: 'admin@workforce.demo',
      role: 'admin',
      fullName: 'Vikram Mehta (Admin)',
    },
  },
  {
    email: 'rahul@workforce.demo',
    password: 'Employee@123',
    user: {
      userId: 'demo-employee-1',
      email: 'rahul@workforce.demo',
      role: 'employee',
      fullName: 'Rahul Sharma',
      employeeId: 'EMP-0001',
    },
  },
  {
    email: 'priya@workforce.demo',
    password: 'Employee@123',
    user: {
      userId: 'demo-employee-2',
      email: 'priya@workforce.demo',
      role: 'employee',
      fullName: 'Priya Nair',
      employeeId: 'EMP-0002',
    },
  },
];

function isAuthUser(value: unknown): value is AuthUser {
  if (!value || typeof value !== 'object') return false;
  const user = value as Record<string, unknown>;
  return (
    typeof user.userId === 'string' &&
    typeof user.email === 'string' &&
    (user.role === 'admin' || user.role === 'employee') &&
    typeof user.fullName === 'string'
  );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isDemoOnlyMode) {
      const savedUser = localStorage.getItem('wf_demo_user');
      if (savedUser) {
        try {
          const parsedUser: unknown = JSON.parse(savedUser);
          if (isAuthUser(parsedUser)) {
            setUser(parsedUser);
          } else {
            localStorage.removeItem('wf_demo_user');
          }
        } catch {
          localStorage.removeItem('wf_demo_user');
        }
      }
      setLoading(false);
      return;
    }

    localStorage.removeItem('wf_demo_user');
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    apiRequest<{ user: AuthUser }>('/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => {
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string): Promise<AuthUser> => {
    if (isDemoOnlyMode) {
      const account = demoAccounts.find(
        (candidate) =>
          candidate.email === email.toLowerCase().trim() && candidate.password === password
      );
      if (!account) {
        throw new Error('Invalid email or password');
      }

      setToken(null);
      localStorage.setItem('wf_demo_user', JSON.stringify(account.user));
      setUser(account.user);
      return account.user;
    }

    const res = await apiRequest<{ token: string; user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.removeItem('wf_demo_user');
    setToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    if (!isDemoOnlyMode) {
      apiRequest('/auth/logout', { method: 'POST' }).catch(() => {});
    }
    localStorage.removeItem('wf_demo_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
