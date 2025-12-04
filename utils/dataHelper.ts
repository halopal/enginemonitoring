
import { EngineData } from '../types';
import * as XLSX from 'xlsx';

// Helper to generate realistic mock data if no CSV is uploaded
export const generateMockData = (days = 7): EngineData[] => {
  const data: EngineData[] = [];
  const now = new Date();
  const points = days * 24; // Hourly data

  let currentLat = 34.0522;
  let currentLon = -118.2437;

  // Constants for realistic simulation
  const MAX_RPM = 900;
  const IDLE_RPM = 0;
  
  // Propeller Law: Power ~ RPM^3, Consumption ~ Power ~ RPM^3
  // Let's say at 900 RPM (100%), consumption is ~300 L/hr
  const kFactor = 300 / Math.pow(MAX_RPM, 3); 

  for (let i = 0; i < points; i++) {
    const time = new Date(now.getTime() - (points - i) * 60 * 60 * 1000);
    
    // Simulate engine cycles (Running vs Stopped vs Slow Steaming)
    const cycle = Math.sin(i / 20); 
    const isRunning = cycle > -0.6; // 80% uptime
    
    let pmeRpm = 0;
    if (isRunning) {
        // Vary RPM based on "operations"
        const rpmVariance = Math.sin(i / 5) * 100; // Fluctuate between modes
        pmeRpm = 750 + rpmVariance + (Math.random() * 20); // Base ~750 +/- variance
        if (pmeRpm > MAX_RPM) pmeRpm = MAX_RPM;
    }

    // Drift movement
    currentLat += (Math.random() - 0.4) * 0.1;
    currentLon += (Math.random() - 0.4) * 0.1;

    // Fuel Consumption Physics Simulation
    // Base Ideal Consumption
    let baseCons = isRunning ? kFactor * Math.pow(pmeRpm, 3) : 0;
    
    // Add "Inefficiency" factors (Weather, fouling) - random noise added to consumption
    // Sometimes we burn 10% more for same RPM due to head wind
    const weatherFactor = 1.0 + (Math.max(0, Math.sin(i / 15)) * 0.15); 
    const pmeConsumptionRate = baseCons * weatherFactor * (0.95 + Math.random() * 0.1); 

    // Temperatures follow load
    const loadFactor = isRunning ? (pmeRpm / MAX_RPM) * 100 : 0;

    data.push({
      id: i.toString(),
      dateTime: time,
      latitude: currentLat,
      longitude: currentLon,
      speedKnots: isRunning ? (pmeRpm / MAX_RPM) * 18 * (1/weatherFactor) : 0, // Speed drops with bad weather
      heading: Math.abs(Math.sin(i/50) * 360),

      // RPM
      pmeRpm: Math.floor(pmeRpm),
      smeRpm: Math.floor(isRunning ? pmeRpm * 0.9 : 0),
      ae1Rpm: Math.floor(isRunning ? 600 + Math.random() * 5 : 0),
      ae2Rpm: Math.floor(isRunning ? 600 + Math.random() * 5 : 0),
      ae3Rpm: 0,
      pmeDesiredRpm: isRunning ? 750 : 0,
      smeDesiredRpm: isRunning ? 750 : 0,

      // Temperatures (Correlated with Load)
      pmeCoolantTemp: isRunning ? 80 + (loadFactor * 0.15) + (Math.random() * 2) : 25,
      smeCoolantTemp: isRunning ? 78 + (loadFactor * 0.15) + (Math.random() * 2) : 25,
      pmeTemp: isRunning ? 85 + (loadFactor * 0.1) : 30,
      smeTemp: isRunning ? 83 + (loadFactor * 0.1) : 30,
      aeCommInTemp: 25,
      aeCommOutTemp: 35,
      pmeManifoldTemp: isRunning ? 35 + (loadFactor * 0.2) : 20,
      smeManifoldTemp: isRunning ? 30 + (loadFactor * 0.2) : 20,

      // Pressures
      pmeOilPressure: isRunning ? 420 + (Math.random() * 10) : 0,
      smeOilPressure: isRunning ? 400 + (Math.random() * 10) : 0,
      pmeBoostPressure: isRunning ? (loadFactor * 2.5) + (Math.random() * 10) : 0,
      smeBoostPressure: isRunning ? (loadFactor * 2.3) + (Math.random() * 10) : 0,
      pmePressure: 100,
      smePressure: 100,

      // Fuel
      pmeConsumptionRate: pmeConsumptionRate,
      smeConsumptionRate: pmeConsumptionRate * 0.9,
      aeConsumptionRate: isRunning ? 25 + Math.random() * 2 : 0,
      meConsumptionRate: 0,
      
      pmeTotalVolume: i * 150, // Cumulative mock
      smeTotalConsumption: i * 130,
      aeTotalConsumption: i * 25,
      meTotalConsumption: 0,
      aeCommInTotalVolume: 0,
      aeCommOutTotalVolume: 0,
      vesselDailyConsumption: pmeConsumptionRate * 24, // Rough daily approx
      aeDailyConsumption: 600,
      meDailyConsumption: pmeConsumptionRate * 24,

      // Status
      pmeThrottlePos: isRunning ? loadFactor : 0,
      smeThrottlePos: isRunning ? loadFactor * 0.9 : 0,
      pmeLoadFactor: isRunning ? loadFactor : 0,
      smeLoadFactor: isRunning ? loadFactor * 0.9 : 0,
      pmeRunningHours: 12000 + i,
      smeRunningHours: 11000 + i,
      ae1RunningHours: 5000 + i,
      ae2RunningHours: 5000 + i,
      ae3RunningHours: 0,
      pmeBatteryVoltage: 24.5 + (Math.random() * 0.2),
      smeBatteryVoltage: 24.5 + (Math.random() * 0.2),

      // AE Comm Extra
      aeCommInMassFlow: 0,
      aeCommOutMassFlow: 0,
      aeCommInDensity: 0.85,
      aeCommOutDensity: 0.84,
      aeCommInFlowRate: 0,
      aeCommOutFlowRate: 0,
      aeCommInMassTotal: 0,
      aeCommOutMassTotal: 0,
      aeCommInDriveGain: 0,
      aeCommOutDriveGain: 0,
    });
  }
  return data;
};

// Map column headers to property indices
const getColumnMap = (headers: string[]) => {
    const idx = (keyPart: string) => headers.findIndex(h => h && h.toString().toLowerCase().includes(keyPart.toLowerCase()));
    
    // Strict match helper for when simple inclusion is ambiguous (e.g. "PME Pressure" vs "PME Oil Pressure")
    const idxStrict = (keyPart: string) => headers.findIndex(h => h && h.toString().toLowerCase() === keyPart.toLowerCase());
    
    // Use inclusion by default but fallback to exact if needed, or order carefuly
    return {
        date: idx('Date Time'),
        lat: idx('LATITUDE'),
        lon: idx('LONGITUDE'),
        speed: idx('SPEED (Knot)'),
        heading: idx('HEADING'),
        
        pmeTotVol: idx('PME Total Volume'),
        aeCommInVol: idx('AE Comm In Total Volume'),
        aeCommOutVol: idx('AE Comm Out Total Volume'),
        
        pmeConsRate: idx('PME Consumption Rate'),
        smeConsRate: idx('SME Consumption Rate'),
        aeConsRate: idx('AE Consumption Rate'),
        meConsRate: idx('ME Consumption Rate'),
        
        pmeThrottle: idx('PME Throttle Position'),
        smeThrottle: idx('SME Throttle Position'),
        pmeLoad: idx('PME Load Factor'),
        smeLoad: idx('SME Load Factor'),
        
        pmeRpm: idx('PME Engine Speed'),
        smeRpm: idx('SME Engine Speed'),
        ae1Rpm: idx('AE1 Engine Speed'),
        ae2Rpm: idx('AE2 Engine Speed'),
        ae3Rpm: idx('AE3 Engine Speed'),
        pmeDesRpm: idx('PME Desired Engine Speed'),
        smeDesRpm: idx('SME Desired Engine Speed'),
        
        pmeHrs: idx('PME Running Hours'),
        smeHrs: idx('SME Running Hours'),
        ae1Hrs: idx('AE1 Running Hours'),
        ae2Hrs: idx('AE2 Running Hours'),
        ae3Hrs: idx('AE3 Running Hours'),
        
        pmeCoolant: idx('PME Coolant Temperature'),
        smeCoolant: idx('SME Coolant Temperature'),
        pmeTemp: idxStrict('PME Temperature (C Deg)'), // Use strict if needed or ensure unique substring
        smeTemp: idxStrict('SME Temperature (C Deg)'),
        aeCommInTemp: idx('AE Comm In Temperature'),
        aeCommOutTemp: idx('AE Comm Out Temperature'),
        
        pmePress: idxStrict('PME Pressure (kPa)'),
        smePress: idxStrict('SME Pressure (kPa)'),
        pmeOil: idx('PME Oil Pressure'),
        smeOil: idx('SME Oil Pressure'),
        pmeBoost: idx('PME Boost Pressure'),
        smeBoost: idx('SME Boost Pressure'),
        
        pmeManifold: idx('PME Manifold Temperature'),
        smeManifold: idx('SME Manifold Temperature'),
        
        pmeBat: idx('PME Battery Voltage'),
        smeBat: idx('SME Battery Voltage'),
        
        smeTotCons: idx('SME Total Consumption'),
        aeTotCons: idx('AE Total Consumption'),
        meTotCons: idx('ME Total Consumption'),
        
        aeCommInMass: idx('AE Comm In Mass Flow Rate'),
        aeCommOutMass: idx('AE Comm Out Mass Flow Rate'),
        aeCommInDen: idx('AE Comm In Density'),
        aeCommOutDen: idx('AE Comm Out Density'),
        aeCommInFlow: idx('AE Comm In Flow Rate'),
        aeCommOutFlow: idx('AE Comm Out Flow Rate'),
        aeCommInMassTot: idx('AE Comm In Mass Total'),
        aeCommOutMassTot: idx('AE Comm Out Mass Total'),
        aeCommInGain: idx('AE Comm In Drive Gain'),
        aeCommOutGain: idx('AE Comm Out Drive Gain'),
        
        vesselDaily: idx('Vessel Daily Consumption'),
        aeDaily: idx('AE Daily Consumption'),
        meDaily: idx('ME Daily Consumption'),
    };
};

const parseValue = (val: any): number => {
    if (typeof val === 'number') return val;
    if (!val) return 0;
    const cleanVal = val.toString().replace(/,/g, '');
    const num = parseFloat(cleanVal);
    return isNaN(num) ? 0 : num;
};

// Simple CSV parser for the specific schema requested
export const parseCSV = (csvText: string): EngineData[] => {
  const lines = csvText.split('\n');
  const headers = lines[0].split(',').map(h => h.trim());
  
  const data: EngineData[] = [];
  const cm = getColumnMap(headers);

  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    
    // Handle potential quotes in CSV (very basic handling, assumes standard CSV)
    // For robust CSV parsing, a library is usually better, but for this:
    const row = lines[i].split(',').map(c => c.trim());
    
    // Date parsing
    const dateStr = row[cm.date];
    const date = new Date(dateStr);
    
    if (isNaN(date.getTime())) continue; // Skip invalid dates

    data.push(mapRowToData(i.toString(), date, row, cm));
  }
  
  return data;
};

// Excel Parser using SheetJS
export const parseExcel = (buffer: ArrayBuffer): EngineData[] => {
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    
    // Convert to JSON array of arrays
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
    
    if (jsonData.length === 0) return [];
    
    const headers = jsonData[0] as string[];
    const cm = getColumnMap(headers);
    const data: EngineData[] = [];

    for (let i = 1; i < jsonData.length; i++) {
        const row = jsonData[i];
        if (!row || row.length === 0) continue;

        let date: Date;
        // Check if raw value is already a Date (thanks to cellDates: true)
        if (row[cm.date] instanceof Date) {
            date = row[cm.date];
        } else {
            // Fallback for string dates
            date = new Date(row[cm.date]);
        }

        if (isNaN(date.getTime())) continue;

        data.push(mapRowToData(i.toString(), date, row, cm));
    }

    return data;
};

// Shared mapper function to avoid code duplication between CSV and Excel
const mapRowToData = (id: string, date: Date, row: any[], cm: any): EngineData => {
    // Helper to safely get value from row index
    const v = (idx: number) => (idx >= 0 && row[idx] !== undefined) ? parseValue(row[idx]) : 0;

    return {
      id,
      dateTime: date,
      latitude: v(cm.lat),
      longitude: v(cm.lon),
      speedKnots: v(cm.speed),
      heading: v(cm.heading),

      pmeTotalVolume: v(cm.pmeTotVol),
      aeCommInTotalVolume: v(cm.aeCommInVol),
      aeCommOutTotalVolume: v(cm.aeCommOutVol),
      smeTotalConsumption: v(cm.smeTotCons),
      aeTotalConsumption: v(cm.aeTotCons),
      meTotalConsumption: v(cm.meTotCons),

      pmeConsumptionRate: v(cm.pmeConsRate),
      smeConsumptionRate: v(cm.smeConsRate),
      aeConsumptionRate: v(cm.aeConsRate),
      meConsumptionRate: v(cm.meConsRate),

      vesselDailyConsumption: v(cm.vesselDaily),
      aeDailyConsumption: v(cm.aeDaily),
      meDailyConsumption: v(cm.meDaily),

      pmeThrottlePos: v(cm.pmeThrottle),
      smeThrottlePos: v(cm.smeThrottle),
      pmeLoadFactor: v(cm.pmeLoad),
      smeLoadFactor: v(cm.smeLoad),
      
      pmeRunningHours: v(cm.pmeHrs),
      smeRunningHours: v(cm.smeHrs),
      ae1RunningHours: v(cm.ae1Hrs),
      ae2RunningHours: v(cm.ae2Hrs),
      ae3RunningHours: v(cm.ae3Hrs),
      
      pmeBatteryVoltage: v(cm.pmeBat),
      smeBatteryVoltage: v(cm.smeBat),

      pmeRpm: v(cm.pmeRpm),
      smeRpm: v(cm.smeRpm),
      ae1Rpm: v(cm.ae1Rpm),
      ae2Rpm: v(cm.ae2Rpm),
      ae3Rpm: v(cm.ae3Rpm),
      pmeDesiredRpm: v(cm.pmeDesRpm),
      smeDesiredRpm: v(cm.smeDesRpm),

      pmeCoolantTemp: v(cm.pmeCoolant),
      smeCoolantTemp: v(cm.smeCoolant),
      pmeTemp: v(cm.pmeTemp),
      smeTemp: v(cm.smeTemp),
      aeCommInTemp: v(cm.aeCommInTemp),
      aeCommOutTemp: v(cm.aeCommOutTemp),
      pmeManifoldTemp: v(cm.pmeManifold),
      smeManifoldTemp: v(cm.smeManifold),

      pmePressure: v(cm.pmePress),
      smePressure: v(cm.smePress),
      pmeOilPressure: v(cm.pmeOil),
      smeOilPressure: v(cm.smeOil),
      pmeBoostPressure: v(cm.pmeBoost),
      smeBoostPressure: v(cm.smeBoost),

      aeCommInMassFlow: v(cm.aeCommInMass),
      aeCommOutMassFlow: v(cm.aeCommOutMass),
      aeCommInDensity: v(cm.aeCommInDen),
      aeCommOutDensity: v(cm.aeCommOutDen),
      aeCommInFlowRate: v(cm.aeCommInFlow),
      aeCommOutFlowRate: v(cm.aeCommOutFlow),
      aeCommInMassTotal: v(cm.aeCommInMassTot),
      aeCommOutMassTotal: v(cm.aeCommOutMassTot),
      aeCommInDriveGain: v(cm.aeCommInGain),
      aeCommOutDriveGain: v(cm.aeCommOutGain),
    };
};

export const calculateTotalDistance = (data: EngineData[]): number => {
  if (data.length < 2) return 0;
  
  const toRad = (val: number) => (val * Math.PI) / 180;
  const R = 3440.065; // Radius of Earth in Nautical Miles
  
  let totalDist = 0;
  
  for (let i = 1; i < data.length; i++) {
    const d1 = data[i-1];
    const d2 = data[i];
    
    // Skip if coordinates are 0 or suspiciously small change
    if(d1.latitude === 0 || d2.latitude === 0) continue;

    const dLat = toRad(d2.latitude - d1.latitude);
    const dLon = toRad(d2.longitude - d1.longitude);
    const lat1 = toRad(d1.latitude);
    const lat2 = toRad(d2.latitude);

    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    totalDist += R * c;
  }
  
  return totalDist;
};

// Database of major locations for reverse geocoding approximation
const MAJOR_LOCATIONS = [
    { name: "Singapore", lat: 1.290270, lon: 103.851959 },
    { name: "Shanghai", lat: 31.2304, lon: 121.4737 },
    { name: "Rotterdam", lat: 51.9244, lon: 4.4777 },
    { name: "Los Angeles", lat: 33.7288, lon: -118.2620 },
    { name: "New York", lat: 40.661, lon: -74.05 },
    { name: "Tokyo", lat: 35.619, lon: 139.751 },
    { name: "Dubai", lat: 25.2048, lon: 55.2708 },
    { name: "Hamburg", lat: 53.5488, lon: 9.9872 },
    { name: "North Atlantic", lat: 40, lon: -40 },
    { name: "South Atlantic", lat: -20, lon: -20 },
    { name: "North Pacific", lat: 40, lon: -160 },
    { name: "South Pacific", lat: -20, lon: -120 },
    { name: "Indian Ocean", lat: -20, lon: 80 },
    { name: "Mediterranean", lat: 35, lon: 18 },
    { name: "Red Sea", lat: 20, lon: 38 },
];

export const getNearestLocation = (lat: number, lon: number): string => {
    if (lat === 0 && lon === 0) return "Unknown";
    
    let minDist = Infinity;
    let nearest = "Open Sea";

    for (const loc of MAJOR_LOCATIONS) {
        const dist = Math.sqrt(Math.pow(loc.lat - lat, 2) + Math.pow(loc.lon - lon, 2));
        if (dist < minDist) {
            minDist = dist;
            nearest = loc.name;
        }
    }
    
    // Simple logic: if very close (<2 degrees ~ 120nm), say "Near", otherwise just the region
    if (minDist < 2.0) return `Near ${nearest}`;
    if (minDist < 15.0) return `${nearest} Region`;
    return "Open Sea";
};
