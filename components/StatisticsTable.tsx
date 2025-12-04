
import React, { useMemo } from 'react';
import { EngineData, PARAM_LABELS } from '../types';
import { ArrowDown, ArrowUp, Minus, AlertTriangle, CheckCircle } from 'lucide-react';

interface StatisticsTableProps {
  data: EngineData[];
  selectedParams: string[];
}

interface StatRow {
  key: string;
  label: string;
  min: number;
  max: number;
  avg: number;
  current: number;
  status: 'normal' | 'warning' | 'critical';
}

export const StatisticsTable: React.FC<StatisticsTableProps> = ({ data, selectedParams }) => {
  const stats = useMemo(() => {
    if (!data.length || !selectedParams.length) return [];

    return selectedParams.map(key => {
      const values = data.map(d => (d as any)[key] as number);
      const validValues = values.filter(v => typeof v === 'number' && !isNaN(v));

      if (validValues.length === 0) return null;

      const min = Math.min(...validValues);
      const max = Math.max(...validValues);
      const sum = validValues.reduce((a, b) => a + b, 0);
      const avg = sum / validValues.length;
      const current = validValues[validValues.length - 1];

      // Simple heuristic for status - can be made configurable later
      let status: 'normal' | 'warning' | 'critical' = 'normal';
      
      if (key.includes('Temp') && max > 95) status = 'warning';
      if (key.includes('Pressure') && max > 500) status = 'warning';
      
      return {
        key,
        label: PARAM_LABELS[key] || key,
        min,
        max,
        avg,
        current,
        status
      };
    }).filter(Boolean) as StatRow[];
  }, [data, selectedParams]);

  if (!stats.length) return <div className="text-center text-slate-500 py-10">Select parameters to view statistics</div>;

  return (
    <div className="w-full">
      <table className="w-full text-left border-collapse">
        <thead className="sticky top-0 z-10">
          <tr className="border-b border-slate-700 bg-slate-800 text-xs uppercase tracking-wider text-slate-400">
            <th className="p-3">Parameter</th>
            <th className="p-3 text-right">Current</th>
            <th className="p-3 text-right">Min</th>
            <th className="p-3 text-right">Avg</th>
            <th className="p-3 text-right">Max</th>
            <th className="p-3 text-center">Status</th>
          </tr>
        </thead>
        <tbody className="text-sm">
          {stats.map((row) => (
            <tr key={row.key} className="border-b border-slate-800 hover:bg-slate-800/30 transition-colors">
              <td className="p-3 font-medium text-slate-200">{row.label}</td>
              <td className="p-3 text-right font-mono text-slate-300">{row.current.toLocaleString(undefined, { maximumFractionDigits: 1 })}</td>
              <td className="p-3 text-right font-mono text-slate-400">{row.min.toLocaleString(undefined, { maximumFractionDigits: 1 })}</td>
              <td className="p-3 text-right font-mono text-blue-400">{row.avg.toLocaleString(undefined, { maximumFractionDigits: 1 })}</td>
              <td className="p-3 text-right font-mono text-slate-400">{row.max.toLocaleString(undefined, { maximumFractionDigits: 1 })}</td>
              <td className="p-3 text-center">
                {row.status === 'normal' ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-xs border border-emerald-500/20">
                    <CheckCircle size={10} /> OK
                  </span>
                ) : (
                   <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 text-xs border border-amber-500/20">
                    <AlertTriangle size={10} /> Check
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
