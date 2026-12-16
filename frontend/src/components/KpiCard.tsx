import React from 'react';

interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  accent?: 'navy' | 'teal' | 'emerald' | 'amber' | 'rose' | 'indigo';
}

const accentMap = {
  navy: 'bg-slate-900 text-white',
  teal: 'bg-teal-50 text-teal-700 border border-teal-100',
  emerald: 'bg-emerald-50 text-emerald-700 border border-emerald-100',
  amber: 'bg-amber-50 text-amber-700 border border-amber-100',
  rose: 'bg-rose-50 text-rose-700 border border-rose-100',
  indigo: 'bg-indigo-50 text-indigo-700 border border-indigo-100',
};

export function KpiCard({ title, value, subtitle, icon, accent = 'teal' }: KpiCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 truncate">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tracking-tight truncate">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-slate-500 truncate">{subtitle}</p>
          )}
        </div>
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${accentMap[accent]}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}
