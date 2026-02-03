import React from 'react';

interface KPICardProps {
  icon: React.ElementType;
  label: string;
  value: string | number;
  trend?: string;
  colorClass: string;
  bgClass: string;
}

export const KPICard = ({ icon: Icon, label, value, trend, colorClass, bgClass }: KPICardProps) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-start justify-between hover:shadow-md transition duration-200">
      <div>
        <p className="text-sm font-bold text-slate-500 mb-1 uppercase tracking-wide">{label}</p>
        <h3 className="text-3xl font-extrabold text-slate-900">{value}</h3>
        {trend && (
          <div className={`flex items-center gap-1 text-xs font-bold mt-2 ${trend.startsWith('+') ? 'text-green-600' : 'text-red-500'}`}>
            {trend.startsWith('+') ? '↑' : '↓'}
            {trend} vs N-1
          </div>
        )}
      </div>
      <div className={`p-3 rounded-xl ${bgClass}`}>
        <Icon className={`w-6 h-6 ${colorClass}`} />
      </div>
    </div>
  );
};
