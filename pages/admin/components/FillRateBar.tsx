import React from 'react';

interface FillRateBarProps {
  percentage: number;
}

export const FillRateBar = ({ percentage }: FillRateBarProps) => {
  let color = 'bg-green-500';
  if (percentage >= 50) color = 'bg-yellow-500';
  if (percentage >= 80) color = 'bg-red-500';

  return (
    <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${percentage}%` }}></div>
    </div>
  );
};
