
import React, { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  ScatterChart,
  Scatter,
  ZAxis,
  ComposedChart,
  Area
} from 'recharts';
import { EngineData, PARAM_LABELS } from '../types';

interface MainChartProps {
  data: EngineData[];
  parameters: string[];
}

export const MainTrendChart: React.FC<MainChartProps> = ({ data, parameters }) => {
  if (data.length === 0) return <div className="h-full flex items-center justify-center text-slate-500">No data available</div>;

  const colors = ["#3b82f6", "#10b981", "#f97316", "#a855f7", "#ef4444"];

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} opacity={0.4} />
        <XAxis 
          dataKey="dateTime" 
          tickFormatter={(date) => new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          stroke="#94a3b8"
          tick={{fontSize: 12}}
          minTickGap={30}
          axisLine={false}
          tickLine={false}
          dy={10}
        />
        <YAxis stroke="#94a3b8" tick={{fontSize: 12}} axisLine={false} tickLine={false} />
        <Tooltip 
          contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f1f5f9', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
          labelFormatter={(label) => new Date(label).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
        />
        <Legend wrapperStyle={{paddingTop: '20px'}} />
        {parameters.map((param, index) => (
          <Line
            key={param}
            type="natural"
            dataKey={param}
            name={PARAM_LABELS[param] || param}
            stroke={colors[index % colors.length]}
            dot={false}
            strokeWidth={3}
            activeDot={{ r: 6, strokeWidth: 0 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
};

interface FuelChartProps {
  data: EngineData[];
}

export const FuelConsumptionChart: React.FC<FuelChartProps> = ({ data }) => {
    // Aggregate by day
    const dailyData = React.useMemo(() => {
        const grouped: Record<string, { pme: number, ae: number }> = {};
        
        data.forEach(d => {
            const day = new Date(d.dateTime).toLocaleDateString();
            if (!grouped[day]) grouped[day] = { pme: 0, ae: 0 };
            grouped[day].pme += d.pmeConsumptionRate; 
            grouped[day].ae += d.aeTotalConsumption;
        });

        return Object.entries(grouped).map(([date, vals]) => ({
            date,
            "PME Consumption": Math.round(vals.pme),
            "AE Consumption": Math.round(vals.ae)
        })).slice(-14); // Last 14 days max for clarity
    }, [data]);

    return (
        <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dailyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} opacity={0.4} />
                <XAxis dataKey="date" stroke="#94a3b8" tick={{fontSize: 10}} axisLine={false} tickLine={false} dy={5} />
                <YAxis stroke="#94a3b8" tick={{fontSize: 10}} axisLine={false} tickLine={false} />
                <Tooltip 
                  cursor={{fill: '#334155', opacity: 0.2}}
                  contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f1f5f9', borderRadius: '8px' }}
                />
                <Legend wrapperStyle={{paddingTop: '10px'}} />
                <Bar dataKey="PME Consumption" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={40} />
                <Bar dataKey="AE Consumption" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={40} />
            </BarChart>
        </ResponsiveContainer>
    );
};

interface RouteMapProps {
    data: EngineData[];
}

export const RoutePlotter: React.FC<RouteMapProps> = ({ data }) => {
    // Downsample for performance if needed, though 100-200 points is fine
    const routeData = data.filter(d => d.latitude !== 0 && d.longitude !== 0);

    if (routeData.length === 0) return <div className="h-full flex items-center justify-center text-slate-500">No GPS Data</div>;

    return (
        <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.4} />
                <XAxis type="number" dataKey="longitude" name="Longitude" unit="°" stroke="#94a3b8" domain={['auto', 'auto']} tick={{fontSize: 12}} axisLine={false} tickLine={false} />
                <YAxis type="number" dataKey="latitude" name="Latitude" unit="°" stroke="#94a3b8" domain={['auto', 'auto']} tick={{fontSize: 12}} axisLine={false} tickLine={false} />
                <Tooltip 
                  cursor={{ strokeDasharray: '3 3' }} 
                  contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f1f5f9', borderRadius: '8px' }}
                  formatter={(value: number) => value.toFixed(4)}
                />
                <Scatter name="Vessel Track" data={routeData} fill="#f97316" line shape="circle" />
            </ScatterChart>
        </ResponsiveContainer>
    );
};

interface EfficiencyChartProps {
    data: EngineData[];
}

export const EfficiencyScatterChart: React.FC<EfficiencyChartProps> = ({ data }) => {
    const { chartData, idealCurve } = useMemo(() => {
        const filtered = data.filter(d => d.pmeRpm > 100 && d.pmeConsumptionRate > 10);
        if(filtered.length === 0) return { chartData: [], idealCurve: [] };

        // 1. Calculate Ideal Curve using "Propeller Law" (Cubic: Consumption = k * RPM^3)
        // We find 'k' by taking the average of the most efficient points (lowest rate per RPM)
        // or just fitting to the max point in the data for a relative baseline.
        
        let maxRpm = 0;
        let maxCons = 0;
        
        filtered.forEach(d => {
            if(d.pmeRpm > maxRpm) {
                maxRpm = d.pmeRpm;
                maxCons = d.pmeConsumptionRate; // rough approx
            }
        });

        // Use a cubic constant k. k = Rate / RPM^3
        const k = maxCons / Math.pow(maxRpm, 3);
        
        // Generate ideal points for the line
        const idealPoints = [];
        const step = 50;
        for(let r = 200; r <= maxRpm + 100; r += step) {
            idealPoints.push({
                rpm: r,
                idealConsumption: k * Math.pow(r, 3) * 0.95 // 95% of max observed as "Ideal/Clean" baseline
            });
        }

        // Merge for Composed Chart. 
        // Note: Recharts ComposedChart needs one data array. 
        // We will just pass the scatter data as main, and the ideal curve as a separate prop isn't straightforward in one array
        // if X values don't match. 
        // Trick: We will just plot the scatter. The line will be a separate series derived from the same domain?
        // Actually, for ComposedChart with Scatter + Line, it's best if the Line data shares the X-axis.
        // But RPMs are continuous. 
        // Simpler approach: Just use the scatter data, but add an 'ideal' property to every point for the line?
        // No, that creates a jagged line if data is noisy.
        
        // We will create a dataset that includes BOTH the scatter points AND the curve points.
        // Recharts is flexible. We can have `data` for the chart, and specific `data` props for specific lines.
        
        const scatterPoints = filtered.map(d => ({
            rpm: d.pmeRpm,
            consumption: d.pmeConsumptionRate,
            type: 'actual'
        }));

        return { chartData: scatterPoints, idealCurve: idealPoints };
    }, [data]);

    return (
        <div className="h-full w-full relative">
            <ResponsiveContainer width="100%" height="100%">
                <ComposedChart margin={{ top: 20, right: 20, bottom: 20, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.4} />
                    <XAxis 
                        dataKey="rpm" 
                        type="number" 
                        name="RPM" 
                        unit=" rpm"
                        domain={['dataMin - 50', 'dataMax + 50']}
                        stroke="#94a3b8" 
                        tick={{fontSize: 12}} 
                        tickLine={false}
                        axisLine={false}
                        label={{ value: 'Engine Speed (RPM)', position: 'insideBottom', offset: -10, fill: '#94a3b8', fontSize: 10 }}
                    />
                    <YAxis 
                        dataKey="consumption" 
                        type="number" 
                        name="Consumption" 
                        unit=" L/hr"
                        stroke="#94a3b8" 
                        tick={{fontSize: 12}} 
                        tickLine={false}
                        axisLine={false}
                        label={{ value: 'Fuel Rate (L/hr)', angle: -90, position: 'insideLeft', fill: '#94a3b8', fontSize: 10 }}
                    />
                    <Tooltip 
                        cursor={{ strokeDasharray: '3 3' }} 
                        content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                                const pt = payload[0].payload;
                                // Determine efficiency status based on generic cubic law approximation inside tooltip
                                const k = 300 / Math.pow(900, 3); // approximate from mock logic
                                const expected = k * Math.pow(pt.rpm, 3);
                                const diff = pt.consumption - expected;
                                const isHeavy = diff > (expected * 0.05);
                                const isGood = diff <= (expected * 0.05);

                                return (
                                    <div className="bg-slate-900 border border-slate-700 p-3 rounded shadow-lg text-xs">
                                        <p className="font-bold text-slate-200 mb-1">Engine Point</p>
                                        <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                                            <span className="text-slate-400">RPM:</span>
                                            <span className="text-right text-slate-200">{pt.rpm}</span>
                                            <span className="text-slate-400">Fuel Rate:</span>
                                            <span className="text-right text-slate-200">{pt.consumption?.toFixed(1)} L/hr</span>
                                            <span className="text-slate-400">Status:</span>
                                            <span className={`text-right font-bold ${isHeavy ? 'text-red-400' : 'text-emerald-400'}`}>
                                                {isHeavy ? 'High Load' : 'Efficient'}
                                            </span>
                                        </div>
                                    </div>
                                );
                            }
                            return null;
                        }}
                    />
                    <Legend verticalAlign="top" align="right" height={30} iconSize={8} wrapperStyle={{ fontSize: '12px' }}/>
                    
                    {/* The Ideal Curve */}
                    <Line 
                        data={idealCurve} 
                        dataKey="idealConsumption" 
                        stroke="#10b981" 
                        strokeWidth={2} 
                        dot={false} 
                        name="Ideal Propeller Curve" 
                        type="monotone"
                        strokeDasharray="5 5"
                        isAnimationActive={false}
                    />

                    {/* The Actual Data */}
                    <Scatter 
                        data={chartData} 
                        name="Actual Operation" 
                        dataKey="consumption" 
                        fill="#8b5cf6" 
                        fillOpacity={0.6}
                    />
                </ComposedChart>
            </ResponsiveContainer>
            
            {/* Matrix Explanation Overlay */}
            <div className="absolute top-8 left-10 pointer-events-none opacity-50">
                <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2 text-[10px] text-red-300">
                        <div className="w-2 h-2 rounded-full bg-red-400/50"></div>
                        <span>Heavy Running (Above)</span>
                    </div>
                     <div className="flex items-center gap-2 text-[10px] text-emerald-300">
                        <div className="w-2 h-2 rounded-full bg-emerald-400/50"></div>
                        <span>Optimal Range (On Line)</span>
                    </div>
                </div>
            </div>
        </div>
    );
};
