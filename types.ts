
export interface EngineData {
  id: string;
  dateTime: Date;
  
  // Navigation
  latitude: number;
  longitude: number;
  speedKnots: number;
  heading: number;

  // Fuel - Volumes
  pmeTotalVolume: number;
  aeCommInTotalVolume: number;
  aeCommOutTotalVolume: number;
  smeTotalConsumption: number;
  aeTotalConsumption: number;
  meTotalConsumption: number;

  // Fuel - Rates
  pmeConsumptionRate: number;
  smeConsumptionRate: number;
  aeConsumptionRate: number;
  meConsumptionRate: number;
  
  // Fuel - Daily
  vesselDailyConsumption: number;
  aeDailyConsumption: number;
  meDailyConsumption: number;

  // Engine Status
  pmeThrottlePos: number;
  smeThrottlePos: number;
  pmeLoadFactor: number;
  smeLoadFactor: number;
  pmeRunningHours: number;
  smeRunningHours: number;
  ae1RunningHours: number;
  ae2RunningHours: number;
  ae3RunningHours: number;
  pmeBatteryVoltage: number;
  smeBatteryVoltage: number;

  // RPM
  pmeRpm: number;
  smeRpm: number;
  ae1Rpm: number;
  ae2Rpm: number;
  ae3Rpm: number;
  pmeDesiredRpm: number;
  smeDesiredRpm: number;

  // Temperatures
  pmeCoolantTemp: number;
  smeCoolantTemp: number;
  pmeTemp: number;
  smeTemp: number;
  aeCommInTemp: number;
  aeCommOutTemp: number;
  pmeManifoldTemp: number;
  smeManifoldTemp: number;

  // Pressures
  pmePressure: number;
  smePressure: number;
  pmeOilPressure: number;
  smeOilPressure: number;
  pmeBoostPressure: number;
  smeBoostPressure: number;

  // Mass Flow / Density (AE Comm)
  aeCommInMassFlow: number;
  aeCommOutMassFlow: number;
  aeCommInDensity: number;
  aeCommOutDensity: number;
  aeCommInFlowRate: number;
  aeCommOutFlowRate: number;
  aeCommInMassTotal: number;
  aeCommOutMassTotal: number;
  aeCommInDriveGain: number;
  aeCommOutDriveGain: number;
}

// Group parameters by their physical asset/engine
export const ASSET_MAPPINGS: Record<string, { label: string, prefixes: string[], defaultParams: string[] }> = {
  "PME": {
    label: "Main Engine (PME)",
    prefixes: ["pme"],
    defaultParams: ["pmeRpm", "pmeCoolantTemp", "pmeLoadFactor"]
  },
  "SME": {
    label: "Sec. Main Engine (SME)",
    prefixes: ["sme"],
    defaultParams: ["smeRpm", "smeCoolantTemp"]
  },
  "AE1": {
    label: "Aux Engine 1 (AE1)",
    prefixes: ["ae1"],
    defaultParams: ["ae1Rpm", "ae1RunningHours"]
  },
  "AE2": {
    label: "Aux Engine 2 (AE2)",
    prefixes: ["ae2"],
    defaultParams: ["ae2Rpm", "ae2RunningHours"]
  },
  "AE3": {
    label: "Aux Engine 3 (AE3)",
    prefixes: ["ae3"],
    defaultParams: ["ae3Rpm", "ae3RunningHours"]
  },
  "NAV": {
    label: "Navigation & Location",
    prefixes: ["speed", "heading", "latitude", "longitude", "vessel"],
    defaultParams: ["speedKnots"]
  },
  "FUEL": {
    label: "Fuel Systems (General)",
    prefixes: ["aeComm", "aeTotal", "meTotal", "aeConsumption", "meConsumption"],
    defaultParams: ["aeTotalConsumption"]
  }
};

export const PARAM_CATEGORIES = {
  "Speed & RPM": [
    { key: "speedKnots", label: "Vessel Speed (Knots)" },
    { key: "pmeRpm", label: "PME Speed (RPM)" },
    { key: "smeRpm", label: "SME Speed (RPM)" },
    { key: "ae1Rpm", label: "AE1 Speed (RPM)" },
    { key: "ae2Rpm", label: "AE2 Speed (RPM)" },
    { key: "ae3Rpm", label: "AE3 Speed (RPM)" },
    { key: "pmeDesiredRpm", label: "PME Desired (RPM)" },
    { key: "smeDesiredRpm", label: "SME Desired (RPM)" },
  ],
  "Fuel Consumption": [
    { key: "pmeConsumptionRate", label: "PME Rate (L/hr)" },
    { key: "smeConsumptionRate", label: "SME Rate (L/hr)" },
    { key: "aeConsumptionRate", label: "AE Rate (L/hr)" },
    { key: "meConsumptionRate", label: "ME Rate (L/hr)" },
    { key: "vesselDailyConsumption", label: "Vessel Daily (L)" },
    { key: "pmeTotalVolume", label: "PME Total (L)" },
  ],
  "Temperatures": [
    { key: "pmeCoolantTemp", label: "PME Coolant (°C)" },
    { key: "smeCoolantTemp", label: "SME Coolant (°C)" },
    { key: "pmeTemp", label: "PME Temp (°C)" },
    { key: "smeTemp", label: "SME Temp (°C)" },
    { key: "pmeManifoldTemp", label: "PME Manifold (°C)" },
    { key: "smeManifoldTemp", label: "SME Manifold (°C)" },
  ],
  "Pressures": [
    { key: "pmeOilPressure", label: "PME Oil Pressure (kPa)" },
    { key: "smeOilPressure", label: "SME Oil Pressure (kPa)" },
    { key: "pmeBoostPressure", label: "PME Boost Pressure (kPa)" },
    { key: "smeBoostPressure", label: "SME Boost Pressure (kPa)" },
    { key: "pmePressure", label: "PME Pressure (kPa)" },
    { key: "smePressure", label: "SME Pressure (kPa)" },
  ],
  "Engine Load & Status": [
    { key: "pmeLoadFactor", label: "PME Load (%)" },
    { key: "smeLoadFactor", label: "SME Load (%)" },
    { key: "pmeThrottlePos", label: "PME Throttle (%)" },
    { key: "smeThrottlePos", label: "SME Throttle (%)" },
    { key: "pmeBatteryVoltage", label: "PME Battery (V)" },
  ],
  "Navigation": [
    { key: "heading", label: "Heading" },
    { key: "latitude", label: "Latitude" },
    { key: "longitude", label: "Longitude" },
  ]
};

// Flattened labels for easy lookup
export const PARAM_LABELS: Record<string, string> = Object.values(PARAM_CATEGORIES)
  .flat()
  .reduce((acc, curr) => ({ ...acc, [curr.key]: curr.label }), {});
