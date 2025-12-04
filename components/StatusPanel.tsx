
import React, { useMemo } from 'react';
import { AlertTriangle, CheckCircle, AlertOctagon, Clock, Activity, Thermometer, Droplet, ArrowRight, ShieldAlert } from 'lucide-react';
import { EngineData, ASSET_MAPPINGS } from '../types';

interface StatusPanelProps {
  data: EngineData[];
  activeAssets?: string[];
}

interface Incident {
  id: string;
  type: 'high' | 'low';
  severity: 'critical' | 'warning';
  title: string;
  count: number;
  firstTime: Date;
  lastTime: Date;
  peakValue: number;
  unit: string;
  description: string;
  recommendation: string;
  relatedAsset: string;
}

export const StatusPanel: React.FC<StatusPanelProps> = ({ data, activeAssets }) => {
  const incidents = useMemo(() => {
    const map = new Map<string, Incident>();

    const updateIncident = (
        id: string, 
        type: 'high' | 'low',
        severity: Incident['severity'], 
        title: string, 
        date: Date, 
        value: number,
        unit: string,
        descGenerator: (val: number) => string,
        recommendation: string,
        relatedAsset: string
    ) => {
        // Filter out incidents for inactive assets
        if (activeAssets && !activeAssets.includes(relatedAsset)) return;

        const existing = map.get(id);
        
        // Helper to determine if current value is "worse" than stored peak
        const isWorse = existing ? (type === 'low' ? value < existing.peakValue : value > existing.peakValue) : true;

        if (existing) {
            existing.count++;
            if (date < existing.firstTime) existing.firstTime = date;
            if (date > existing.lastTime) existing.lastTime = date;
            
            if (isWorse) {
                existing.peakValue = value;
                existing.description = descGenerator(value); // Regenerate description for the new peak/trough
            }
        } else {
            map.set(id, {
                id,
                type,
                severity,
                title,
                count: 1,
                firstTime: date,
                lastTime: date,
                peakValue: value,
                unit,
                description: descGenerator(value),
                recommendation,
                relatedAsset
            });
        }
    };

    data.forEach(d => {
        // 1. Coolant Temperature Critical (>95)
        if (d.pmeCoolantTemp > 95) {
            updateIncident(
                'pme_crit_temp', 
                'high',
                'critical', 
                'PME Coolant Overheat', 
                d.dateTime, 
                d.pmeCoolantTemp,
                '°C',
                (val) => `Critical thermal event. Coolant temperature peaked at ${val.toFixed(1)}°C. This occurred while engine load was ${d.pmeLoadFactor.toFixed(0)}% and RPM was ${d.pmeRpm}.`,
                'Reduce engine load immediately. Verify expansion tank level and sea water pump flow.',
                'PME'
            );
        } 
        // 2. Coolant Temperature Warning (>90)
        else if (d.pmeCoolantTemp > 90) {
             updateIncident(
                'pme_warn_temp', 
                'high',
                'warning', 
                'PME Coolant High', 
                d.dateTime, 
                d.pmeCoolantTemp,
                '°C',
                (val) => `Elevated temperatures detected, reaching ${val.toFixed(1)}°C. Engine operating under ${d.pmeLoadFactor.toFixed(0)}% load.`,
                'Monitor closely. Check sea water intake strainers for blockage.',
                'PME'
            );
        }

        // 3. Oil Pressure Low (Critical) (<200 while running)
        if (d.pmeRpm > 600 && d.pmeOilPressure < 200) {
             updateIncident(
                'pme_low_oil', 
                'low',
                'critical', 
                'Low Oil Pressure', 
                d.dateTime, 
                d.pmeOilPressure,
                'kPa',
                (val) => `Dangerous drop in oil pressure to ${val.toFixed(0)} kPa detected while engine running at ${d.pmeRpm} RPM.`,
                'STOP ENGINE IMMEDIATELY. Inspect for leaks, check oil level, and inspect oil filters.',
                'PME'
            );
        }

        // 4. Boost Pressure High (>280)
        if (d.pmeBoostPressure > 280) {
             updateIncident(
                'pme_high_boost', 
                'high',
                'warning', 
                'Boost Pressure High', 
                d.dateTime, 
                d.pmeBoostPressure,
                'kPa',
                (val) => `Boost pressure exceeded normal range, peaking at ${val.toFixed(0)} kPa with throttle at ${d.pmeThrottlePos.toFixed(0)}%.`,
                'Check wastegate operation and fuel rack settings for anomalies.',
                'PME'
            );
        }
        
        // 5. Battery Voltage Low (<22V)
        if (d.pmeBatteryVoltage < 22 && d.pmeBatteryVoltage > 0) {
            updateIncident(
                'pme_low_batt',
                'low',
                'warning',
                'Low Battery Voltage',
                d.dateTime, 
                d.pmeBatteryVoltage,
                'V',
                (val) => `System voltage dropped to ${val.toFixed(1)}V, indicating potential alternator or battery bank issue.`,
                'Check alternator output and battery connections.',
                'PME'
            )
        }

        // --- SME CHECKS (Similar logic) ---
        if (d.smeCoolantTemp > 95) {
             updateIncident(
                'sme_crit_temp', 'high', 'critical', 'SME Coolant Overheat', d.dateTime, d.smeCoolantTemp, '°C',
                (val) => `SME Coolant peaked at ${val.toFixed(1)}°C.`, 'Check cooling system.', 'SME'
            );
        }
        if (d.smeRpm > 600 && d.smeOilPressure < 200) {
             updateIncident(
                'sme_low_oil', 'low', 'critical', 'SME Low Oil Pressure', d.dateTime, d.smeOilPressure, 'kPa',
                (val) => `SME Oil Pressure dropped to ${val.toFixed(0)} kPa.`, 'STOP SME IMMEDIATELY.', 'SME'
            );
        }

        // --- NAV CHECKS ---
        if (d.speedKnots > 25) {
            updateIncident(
                'nav_speed', 'high', 'warning', 'Overspeed', d.dateTime, d.speedKnots, 'knots',
                (val) => `Vessel speed reached ${val.toFixed(1)} knots, exceeding typical efficiency range.`, 'Reduce speed to improve fuel economy.', 'NAV'
            );
        }
    });

    return Array.from(map.values()).sort((a, b) => {
        // Critical first
        if (a.severity === 'critical' && b.severity !== 'critical') return -1;
        if (b.severity === 'critical' && a.severity !== 'critical') return 1;
        // Then by recency
        return b.lastTime.getTime() - a.lastTime.getTime();
    });

  }, [data, activeAssets]);
  
  // Helper for duration display
  const getDurationString = (start: Date, end: Date) => {
      const diffMs = end.getTime() - start.getTime();
      const minutes = Math.floor(diffMs / 60000);
      
      if (minutes < 1) return "Momentary";
      if (minutes < 60) return `${minutes} min${minutes > 1 ? 's' : ''}`;
      
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      return `${hours}h ${mins}m`;
  };

  const overallStatus = incidents.some(a => a.severity === 'critical') ? 'critical' 
                      : incidents.some(a => a.severity === 'warning') ? 'warning' 
                      : 'normal';

  return (
    <div className={`flex flex-col h-full rounded-xl border overflow-hidden ${
        overallStatus === 'critical' ? 'bg-red-950/10 border-red-900/30' :
        overallStatus === 'warning' ? 'bg-amber-950/10 border-amber-900/30' :
        'bg-slate-900 border-slate-800'
    }`}>
        {/* Header */}
        <div className={`p-4 border-b flex items-center justify-between shrink-0 ${
             overallStatus === 'critical' ? 'border-red-900/30 bg-red-900/20' :
             overallStatus === 'warning' ? 'border-amber-900/30 bg-amber-900/20' :
             'border-slate-800 bg-slate-800/50'
        }`}>
            <h2 className={`text-base font-semibold flex items-center gap-2 ${
                 overallStatus === 'critical' ? 'text-red-200' :
                 overallStatus === 'warning' ? 'text-amber-200' :
                 'text-slate-100'
            }`}>
                <ShieldAlert size={18} className={
                    overallStatus === 'critical' ? 'text-red-500' :
                    overallStatus === 'warning' ? 'text-amber-500' :
                    'text-emerald-500'
                } />
                System Health Analysis
            </h2>
            <div className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border shadow-sm ${
                 overallStatus === 'critical' ? 'bg-red-500 text-white border-red-400' :
                 overallStatus === 'warning' ? 'bg-amber-500 text-white border-amber-400' :
                 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
            }`}>
                {overallStatus === 'normal' ? 'Normal' : `${incidents.length} Issue${incidents.length > 1 ? 's' : ''}`}
            </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-3">
            {incidents.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 opacity-60">
                    <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center mb-3 ring-1 ring-emerald-500/20">
                         <CheckCircle size={24} className="text-emerald-500" />
                    </div>
                    <p className="text-sm font-medium text-slate-300">All systems nominal</p>
                    <p className="text-xs text-center max-w-[200px]">
                        {activeAssets && activeAssets.length < 5 
                            ? "No issues found in selected assets." 
                            : "Engine parameters are operating within defined safety thresholds."}
                    </p>
                </div>
            ) : (
                incidents.map(incident => (
                    <div key={incident.id} className={`rounded-lg border shadow-sm overflow-hidden flex flex-col ${
                        incident.severity === 'critical' ? 'bg-red-500/5 border-red-500/20' :
                        'bg-amber-500/5 border-amber-500/20'
                    }`}>
                        {/* Incident Header */}
                        <div className={`px-3 py-2 flex justify-between items-center border-b ${
                             incident.severity === 'critical' ? 'border-red-500/10 bg-red-500/10' :
                             'border-amber-500/10 bg-amber-500/10'
                        }`}>
                             <div className="flex items-center gap-2">
                                {incident.severity === 'critical' ? 
                                    <AlertOctagon size={14} className="text-red-400" /> : 
                                    <AlertTriangle size={14} className="text-amber-400" />
                                }
                                <h3 className={`font-semibold text-xs ${
                                    incident.severity === 'critical' ? 'text-red-200' : 'text-amber-200'
                                }`}>{incident.title}</h3>
                            </div>
                            <span className="text-[10px] font-mono opacity-70">
                                {incident.count} Event{incident.count > 1 ? 's' : ''}
                            </span>
                        </div>

                        <div className="p-3 flex flex-col gap-3">
                            {/* Narrative */}
                            <div>
                                <h4 className="text-[10px] text-slate-400 uppercase tracking-wide mb-1">Analysis</h4>
                                <p className="text-xs text-slate-300 leading-relaxed">
                                    {incident.description}
                                </p>
                            </div>

                            {/* Timing Grid */}
                            <div className="grid grid-cols-2 gap-2 bg-slate-950/30 rounded p-2 border border-slate-800/50">
                                <div>
                                    <span className="text-[10px] text-slate-500 block">First Detected</span>
                                    <span className="text-xs font-mono text-slate-300">
                                        {incident.firstTime.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', month: 'numeric', day: 'numeric'})}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-[10px] text-slate-500 block">Last Detected</span>
                                    <span className="text-xs font-mono text-slate-300">
                                        {incident.lastTime.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', month: 'numeric', day: 'numeric'})}
                                    </span>
                                </div>
                                <div className="col-span-2 border-t border-slate-800/50 pt-1 mt-1 flex items-center justify-between">
                                    <span className="text-[10px] text-slate-500">Duration Span</span>
                                    <span className="text-xs font-mono text-blue-300 flex items-center gap-1">
                                        <Clock size={10} />
                                        {getDurationString(incident.firstTime, incident.lastTime)}
                                    </span>
                                </div>
                            </div>

                            {/* Recommendation */}
                            <div className={`p-2 rounded text-xs border ${
                                incident.severity === 'critical' ? 'bg-red-500/10 border-red-500/20 text-red-200' :
                                'bg-amber-500/10 border-amber-500/20 text-amber-200'
                            }`}>
                                <span className="font-bold mr-1">Action:</span>
                                {incident.recommendation}
                            </div>
                        </div>
                    </div>
                ))
            )}
        </div>
    </div>
  );
};
