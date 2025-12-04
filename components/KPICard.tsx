import React from 'react';
import { LucideIcon } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: string | number;
  unit?: string;
  icon: LucideIcon;
  trend?: 'up' | 'down' | 'neutral';
  color?: string;
}

export const KPICard: React.FC<KPICardProps> = ({ title, value, unit, icon: Icon, color = "blue" }) => {
  const colorClasses = {
    blue: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    emerald: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    orange: "bg-orange-500/10 text-orange-400 border-orange-500/20",
    purple: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  };

  const activeColor = colorClasses[color as keyof typeof colorClasses] || colorClasses.blue;

  return (
    <div className={`flex flex-col p-4 rounded-xl border backdrop-blur-sm ${activeColor}`}>
      <div className="flex justify-between items-start mb-2">
        <span className="text-sm font-medium opacity-80">{title}</span>
        <Icon size={18} className="opacity-70" />
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-2xl font-bold">{value}</span>
        {unit && <span className="text-sm opacity-60">{unit}</span>}
      </div>
    </div>
  );
};
