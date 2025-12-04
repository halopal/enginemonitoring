
import React, { useState, useMemo, useEffect } from 'react';
import { 
  Activity, 
  Thermometer, 
  Droplet, 
  Gauge, 
  Calendar, 
  BarChart3,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Filter,
  Ship,
  Clock,
  Navigation,
  Table2,
  TrendingUp,
  Zap,
  MapPin,
  LocateFixed,
  Layers
} from 'lucide-react';
import { EngineData, PARAM_CATEGORIES, ASSET_MAPPINGS } from './types';
import { generateMockData, parseCSV, parseExcel, calculateTotalDistance, getNearestLocation } from './utils/dataHelper';
import { KPICard } from './components/KPICard';
import { MainTrendChart, FuelConsumptionChart, EfficiencyScatterChart } from './components/Charts';
import { StatisticsTable } from './components/StatisticsTable';
import { StatusPanel } from './components/StatusPanel';

interface FilterState {
  dateRange: [Date | null, Date | null];
  selectedParameters: string[];
}

const App: React.FC = () => {
  // --- State ---
  const [data, setData] = useState<EngineData[]>([]);
  const [dataSource, setDataSource] = useState<string>("Generated Sample Data");
  
  // Enabled Assets (PME, SME, etc.)
  const [enabledAssets, setEnabledAssets] = useState<string[]>(Object.keys(ASSET_MAPPINGS));

  const [filters, setFilters] = useState<FilterState>({
    dateRange: [null, null],
    selectedParameters: ['pmeRpm', 'pmeCoolantTemp', 'speedKnots'],
  });
  
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
    "Speed & RPM": true,
    "Fuel Consumption": false,
    "Temperatures": false,
    "Pressures": false,
    "Engine Load & Status": false,
  });

  // --- Initial Load ---
  useEffect(() => {
    // Only load mock data if no data is present
    if (data.length === 0) {
      const mock = generateMockData(14); // 2 weeks of data
      setData(mock);
      if (mock.length > 0) {
          setFilters(prev => ({
              ...prev,
              dateRange: [mock[0].dateTime, mock[mock.length - 1].dateTime]
          }));
      }
    }
  }, []);

  // --- Handlers ---
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Reset input value to allow re-uploading the same file if needed
    event.target.value = '';

    const isExcel = file.name.endsWith('.xlsx') || file.name.endsWith('.xls');
    
    const onLoadSuccess = (parsed: EngineData[]) => {
      if (parsed.length > 0) {
          setData(parsed);
          setDataSource(file.name);
          setFilters(prev => ({
              ...prev,
              dateRange: [parsed[0].dateTime, parsed[parsed.length - 1].dateTime]
          }));
      }
    };

    if (isExcel) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const buffer = e.target?.result as ArrayBuffer;
            try {
                const parsed = parseExcel(buffer);
                onLoadSuccess(parsed);
            } catch (err) {
                console.error("Failed to parse Excel file", err);
                alert("Error parsing Excel file. Please check format.");
            }
        };
        reader.readAsArrayBuffer(file);
    } else {
        const reader = new FileReader();
        reader.onload = (e) => {
            const text = e.target?.result as string;
            try {
                const parsed = parseCSV(text);
                onLoadSuccess(parsed);
            } catch (err) {
                console.error("Failed to parse CSV file", err);
                alert("Error parsing CSV file. Please check format.");
            }
        };
        reader.readAsText(file);
    }
  };

  const handleAssetToggle = (assetKey: string) => {
    setEnabledAssets(prev => {
        const isCurrentlyEnabled = prev.includes(assetKey);
        const mapping = ASSET_MAPPINGS[assetKey];

        if (isCurrentlyEnabled) {
            // Turning OFF: Remove all parameters associated with this asset from selection
            const prefixes = mapping.prefixes;
            setFilters(f => ({
                ...f,
                selectedParameters: f.selectedParameters.filter(p => 
                    !prefixes.some(pre => p.toLowerCase().startsWith(pre.toLowerCase()))
                )
            }));
            return prev.filter(k => k !== assetKey);
        } else {
            // Turning ON: Add default params for this asset
            setFilters(f => ({
                ...f,
                selectedParameters: [...new Set([...f.selectedParameters, ...mapping.defaultParams])]
            }));
            return [...prev, assetKey];
        }
    });
  };

  const handleParamToggle = (param: string) => {
    setFilters(prev => {
      const exists = prev.selectedParameters.includes(param);
      if (exists) {
        return { ...prev, selectedParameters: prev.selectedParameters.filter(p => p !== param) };
      } else {
        return { ...prev, selectedParameters: [...prev.selectedParameters, param] };
      }
    });
  };

  const handleCategoryToggle = (cat: string) => {
    setExpandedCategories(prev => ({ ...prev, [cat]: !prev[cat] }));
  };

  const handleDateChange = (type: 'start' | 'end', value: string) => {
      if (!value) return;
      const [year, month, day] = value.split('-').map(Number);
      const newDate = new Date(year, month - 1, day);

      if (type === 'start') {
          newDate.setHours(0, 0, 0, 0);
          setFilters(prev => ({ ...prev, dateRange: [newDate, prev.dateRange[1]] }));
      } else {
          newDate.setHours(23, 59, 59, 999);
          setFilters(prev => ({ ...prev, dateRange: [prev.dateRange[0], newDate] }));
      }
  };

  const handleResetDate = () => {
    if (data.length === 0) return;
    setFilters(prev => ({
        ...prev,
        dateRange: [data[0].dateTime, data[data.length - 1].dateTime]
    }));
  };

  const formatDateForInput = (date: Date | null) => {
      if (!date) return '';
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, '0');
      const d = String(date.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
  };

  // --- Derived Data ---
  const filteredData = useMemo(() => {
    if (!data.length) return [];
    
    let filtered = [...data];
    
    if (filters.dateRange[0] && filters.dateRange[1]) {
      const start = filters.dateRange[0].getTime();
      const end = filters.dateRange[1].getTime();
      filtered = filtered.filter(d => {
        const t = d.dateTime.getTime();
        return t >= start && t <= end;
      });
    }
    return filtered;
  }, [data, filters.dateRange]);

  // --- KPI Calculations ---
  const kpis = useMemo(() => {
    if (filteredData.length === 0) return null;

    const avgPmeRpm = filteredData.reduce((acc, curr) => acc + curr.pmeRpm, 0) / filteredData.length;
    const maxTemp = Math.max(...filteredData.map(d => d.pmeCoolantTemp)); 
    // Estimated consumption difference
    const pmeConsumed = (filteredData[filteredData.length - 1].pmeTotalVolume - filteredData[0].pmeTotalVolume);
    
    // Summary Stats
    const totalDistance = calculateTotalDistance(filteredData);
    const avgSpeed = filteredData.reduce((acc, curr) => acc + curr.speedKnots, 0) / filteredData.length;
    
    // Estimate run hours where RPM > 100
    const runHoursPoints = filteredData.filter(d => d.pmeRpm > 100).length;
    let runHours = 0;
    if(filteredData.length > 1) {
       const totalDurationHours = (filteredData[filteredData.length-1].dateTime.getTime() - filteredData[0].dateTime.getTime()) / (1000 * 60 * 60);
       runHours = totalDurationHours * (runHoursPoints / filteredData.length);
    }
    
    // Route Estimation
    const endPoint = filteredData[filteredData.length - 1];
    const endLoc = getNearestLocation(endPoint.latitude, endPoint.longitude);

    return {
      avgRpm: Math.round(avgPmeRpm),
      maxTemp: Math.round(maxTemp),
      totalFuel: pmeConsumed > 0 ? Math.round(pmeConsumed).toLocaleString() : "N/A",
      totalDistance: Math.round(totalDistance),
      avgSpeed: avgSpeed.toFixed(1),
      runHours: Math.round(runHours),
      endLoc,
      currentLat: endPoint.latitude,
      currentLon: endPoint.longitude
    };
  }, [filteredData]);

  // Helper to determine if a parameter should be shown based on enabled assets
  const isParamVisible = (paramKey: string) => {
    return enabledAssets.some(asset => {
        return ASSET_MAPPINGS[asset].prefixes.some(pre => paramKey.toLowerCase().startsWith(pre.toLowerCase()));
    });
  };

  // --- Render ---
  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 font-sans">
      
      {/* Sidebar */}
      <aside className={`${isSidebarOpen ? 'w-80' : 'w-0'} bg-slate-900 border-r border-slate-800 transition-all duration-300 overflow-hidden flex flex-col z-20`}>
        <div className="p-6 border-b border-slate-800 flex items-center gap-3 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
            <Activity className="text-white" size={20} />
          </div>
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-emerald-400">
            EngineMonitor
          </h1>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="p-6 space-y-8">
            
            {/* Data Upload */}
            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Data Source</h3>
              <div className="relative group mb-3">
                  <input 
                    type="file" 
                    accept=".csv, .xlsx, .xls"
                    onChange={handleFileUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <div className="flex items-center justify-center gap-2 w-full py-3 px-4 border border-dashed border-slate-700 rounded-lg text-slate-400 group-hover:border-blue-500 group-hover:text-blue-400 transition-all bg-slate-800/20">
                    <FileSpreadsheet size={18} />
                    <span className="text-sm font-medium">Upload File</span>
                  </div>
              </div>
              
              <div className="flex items-start gap-2 p-3 rounded-md bg-slate-800/50 border border-slate-800">
                <div className="mt-0.5">
                  {dataSource.includes('Sample') ? <AlertCircle size={14} className="text-amber-500" /> : <CheckCircle2 size={14} className="text-emerald-500" />}
                </div>
                <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-400 font-medium mb-0.5">Current Dataset</p>
                    <p className="text-xs text-slate-300 truncate font-mono" title={dataSource}>{dataSource}</p>
                </div>
              </div>
            </div>

            {/* Date Range Filter */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Time Period</h3>
                <button onClick={handleResetDate} className="text-[10px] text-blue-400 hover:text-blue-300">Reset</button>
              </div>
              <div className="space-y-3">
                  <div className="flex flex-col gap-1">
                      <label className="text-xs text-slate-400">Start Date</label>
                      <div className="relative">
                          <Calendar className="absolute left-2.5 top-2.5 text-slate-500" size={14} />
                          <input 
                              type="date"
                              value={formatDateForInput(filters.dateRange[0])}
                              onChange={(e) => handleDateChange('start', e.target.value)}
                              className="w-full bg-slate-800 border border-slate-700 rounded-md py-2 pl-8 pr-3 text-sm text-slate-200 focus:outline-none focus:border-blue-500 transition-colors"
                          />
                      </div>
                  </div>
                  <div className="flex flex-col gap-1">
                      <label className="text-xs text-slate-400">End Date</label>
                      <div className="relative">
                          <Calendar className="absolute left-2.5 top-2.5 text-slate-500" size={14} />
                          <input 
                              type="date"
                              value={formatDateForInput(filters.dateRange[1])}
                              onChange={(e) => handleDateChange('end', e.target.value)}
                              className="w-full bg-slate-800 border border-slate-700 rounded-md py-2 pl-8 pr-3 text-sm text-slate-200 focus:outline-none focus:border-blue-500 transition-colors"
                          />
                      </div>
                  </div>
              </div>
            </div>

            {/* Asset Selection Filter */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Layers size={14} className="text-slate-500" />
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Asset Selection</h3>
              </div>
              <div className="bg-slate-900/50 rounded-lg border border-slate-800 p-2 space-y-1">
                {Object.entries(ASSET_MAPPINGS).map(([key, mapping]) => (
                    <label key={key} className="flex items-center gap-3 p-2 rounded hover:bg-slate-800 cursor-pointer group transition-colors">
                        <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors shrink-0 ${
                            enabledAssets.includes(key) 
                            ? 'bg-blue-600 border-blue-600' 
                            : 'border-slate-600 group-hover:border-slate-500'
                        }`}>
                            {enabledAssets.includes(key) && <CheckCircle2 size={12} className="text-white" />}
                        </div>
                        <input 
                            type="checkbox" 
                            className="hidden" 
                            checked={enabledAssets.includes(key)}
                            onChange={() => handleAssetToggle(key)}
                        />
                        <span className={`text-xs font-medium ${enabledAssets.includes(key) ? 'text-slate-200' : 'text-slate-500'}`}>
                            {mapping.label}
                        </span>
                    </label>
                ))}
              </div>
            </div>

            {/* Parameter Categories (Filtered by Asset) */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Filter size={14} className="text-slate-500" />
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Parameters Details</h3>
              </div>
              
              <div className="space-y-2">
                {Object.entries(PARAM_CATEGORIES).map(([category, params]) => {
                  // Only show params that belong to enabled assets
                  const visibleParams = params.filter(p => isParamVisible(p.key));
                  if (visibleParams.length === 0) return null;

                  return (
                    <div key={category} className="border border-slate-800 rounded-lg overflow-hidden">
                      <button
                        onClick={() => handleCategoryToggle(category)}
                        className="w-full flex items-center justify-between p-3 bg-slate-800/30 hover:bg-slate-800/50 transition-colors text-left"
                      >
                        <span className="text-sm font-medium text-slate-300">{category}</span>
                        {expandedCategories[category] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </button>
                      
                      {expandedCategories[category] && (
                        <div className="p-2 bg-slate-900/50 space-y-1 border-t border-slate-800">
                          {visibleParams.map(({ key, label }) => (
                            <label key={key} className="flex items-center gap-3 p-2 rounded hover:bg-slate-800 cursor-pointer group transition-colors">
                              <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors shrink-0 ${
                                filters.selectedParameters.includes(key) 
                                  ? 'bg-blue-500 border-blue-500' 
                                  : 'border-slate-600 group-hover:border-slate-500'
                              }`}>
                                {filters.selectedParameters.includes(key) && <div className="w-2 h-2 bg-white rounded-sm" />}
                              </div>
                              <input 
                                type="checkbox" 
                                className="hidden" 
                                checked={filters.selectedParameters.includes(key)}
                                onChange={() => handleParamToggle(key)}
                              />
                              <span className={`text-xs ${filters.selectedParameters.includes(key) ? 'text-slate-200' : 'text-slate-400'}`}>
                                {label}
                              </span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        </div>
        
        <div className="p-4 border-t border-slate-800 text-xs text-slate-600 text-center shrink-0">
            v2.2.0 • Engineering Dashboard
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* Mobile Toggle */}
        <button 
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="absolute top-4 left-4 z-50 p-2 bg-slate-800 rounded-md text-slate-400 hover:text-white md:hidden"
        >
          <Activity size={20} />
        </button>

        {/* Voyage Summary Header */}
        {kpis && (
        <div className="bg-slate-900 border-b border-slate-800 p-6 md:px-8 shrink-0 flex flex-col xl:flex-row gap-6 items-start xl:items-center justify-between">
             <div className="flex flex-wrap gap-x-8 gap-y-4">
                <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1"><Ship size={12}/> Total Distance</span>
                    <span className="text-xl font-bold text-white leading-none">{kpis.totalDistance} <span className="text-xs text-slate-500 font-normal">NM</span></span>
                </div>
                <div className="w-px bg-slate-800 h-10 hidden md:block"></div>
                <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1"><Clock size={12}/> Run Hours</span>
                    <span className="text-xl font-bold text-white leading-none">{kpis.runHours} <span className="text-xs text-slate-500 font-normal">Hrs</span></span>
                </div>
                <div className="w-px bg-slate-800 h-10 hidden md:block"></div>
                <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1"><Navigation size={12}/> Avg Speed</span>
                    <span className="text-xl font-bold text-white leading-none">{kpis.avgSpeed} <span className="text-xs text-slate-500 font-normal">Knots</span></span>
                </div>
                <div className="w-px bg-slate-800 h-10 hidden md:block"></div>
                <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1"><Zap size={12}/> PME Fuel</span>
                    <span className="text-xl font-bold text-white leading-none">{kpis.totalFuel} <span className="text-xs text-slate-500 font-normal">L</span></span>
                </div>
             </div>

             {/* Integrated Location Display */}
             {enabledAssets.includes('NAV') && (
                 <div className="flex items-center gap-4 bg-slate-800/50 px-5 py-3 rounded-xl border border-slate-700/50 w-full xl:w-auto mt-2 xl:mt-0">
                    <div className="p-2 bg-blue-500/10 rounded-full text-blue-400 ring-1 ring-blue-500/20">
                        <MapPin size={20} />
                    </div>
                    <div>
                        <div className="text-sm font-bold text-slate-100">{kpis.endLoc}</div>
                        <div className="text-xs font-mono text-slate-500 flex items-center gap-3 mt-0.5">
                            <span className="flex items-center gap-1"><LocateFixed size={10}/> {kpis.currentLat.toFixed(4)}, {kpis.currentLon.toFixed(4)}</span>
                            <span className="text-slate-700">|</span>
                            <span className="text-emerald-500">Live Tracking</span>
                        </div>
                    </div>
                 </div>
             )}
        </div>
        )}

        {/* Dashboard Grid */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 space-y-6">
            
          {/* KPI Cards (Filtered by Asset) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {kpis && (
              <>
                {enabledAssets.includes('PME') && (
                    <KPICard 
                      title="Avg PME Speed" 
                      value={kpis.avgRpm} 
                      unit="RPM" 
                      icon={Gauge} 
                      color="blue"
                    />
                )}
                {enabledAssets.includes('PME') && (
                    <KPICard 
                      title="Max PME Coolant" 
                      value={kpis.maxTemp} 
                      unit="°C" 
                      icon={Thermometer} 
                      color="orange"
                    />
                )}
                {enabledAssets.includes('FUEL') && (
                    <KPICard 
                      title="Period Fuel Cons." 
                      value={kpis.totalFuel} 
                      unit="L" 
                      icon={Droplet} 
                      color="emerald"
                    />
                )}
                {enabledAssets.includes('PME') && (
                    <KPICard 
                      title="Total Running" 
                      value={kpis.runHours} 
                      unit="HRS" 
                      icon={Activity} 
                      color="purple"
                    />
                )}
              </>
            )}
          </div>

          {/* Main Chart */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 h-[400px] shadow-sm flex flex-col">
            <div className="flex justify-between items-center mb-6 shrink-0">
              <h2 className="text-lg font-semibold flex items-center gap-2 text-slate-100">
                <TrendingUp size={20} className="text-blue-500" />
                Parameter Trend Analysis
              </h2>
            </div>
            <div className="flex-1 min-h-0">
                <MainTrendChart data={filteredData} parameters={filters.selectedParameters} />
            </div>
          </div>

          {/* Secondary Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
             {/* Fuel Analysis */}
             {enabledAssets.includes('FUEL') && (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 h-[380px] shadow-sm flex flex-col">
                <h2 className="text-lg font-semibold flex items-center gap-2 mb-4 text-slate-100">
                    <BarChart3 size={20} className="text-emerald-500" />
                    Daily Fuel Consumption
                </h2>
                <div className="flex-1 min-h-0">
                    <FuelConsumptionChart data={filteredData} />
                </div>
                </div>
             )}

             {/* Efficiency Scatter - Only show if PME is enabled */}
             {enabledAssets.includes('PME') && (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 h-[380px] shadow-sm flex flex-col">
                    <h2 className="text-lg font-semibold flex items-center gap-2 mb-4 text-slate-100">
                    <Activity size={20} className="text-purple-500" />
                    Efficiency Curve (RPM vs Fuel)
                    </h2>
                    <div className="flex-1 min-h-0">
                    <EfficiencyScatterChart data={filteredData} />
                    </div>
                </div>
             )}
          </div>

          {/* Bottom Analysis Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-6">
            {/* Status Panel */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl h-[450px] shadow-sm flex flex-col overflow-hidden">
                 <StatusPanel data={filteredData} activeAssets={enabledAssets} />
            </div>

            {/* Statistics Table */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 h-[450px] shadow-sm flex flex-col overflow-hidden">
                <h2 className="text-lg font-semibold flex items-center gap-2 mb-4 text-slate-100">
                    <Table2 size={20} className="text-slate-400" />
                    Key Statistics
                </h2>
                <div className="flex-1 overflow-auto custom-scrollbar border border-slate-800 rounded-lg bg-slate-950/30">
                    <StatisticsTable data={filteredData} selectedParams={filters.selectedParameters} />
                </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
};

export default App;
