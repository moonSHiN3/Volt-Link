export type ChargerStatus = "active" | "idle" | "error";
export type ChargerHealth = "Good" | "Warning" | "Critical";
export type BookingUserType = "Fleet" | "B2C";

export interface StationOverview {
  totalStations: number;
  activeChargers: number;
  avgUtilization: number;
  uptimePercent: number;
  offlineStations: number;
}

export interface StationBenchmark {
  label: string;
  value: string;
  subtext: string;
}

export interface AvailabilityByRegion {
  region: string;
  availability: number;
  utilization: number;
}

export interface LiveChargerStatus {
  id: string;
  station: string;
  status: ChargerStatus;
  energyDrawn: number;
  sessionDuration: string;
  queueLength: number;
  health: ChargerHealth;
}

export interface UtilizationRevenuePoint {
  date: string;
  utilization: number;
  revenue: number;
}

export interface BookingRecord {
  id: string;
  userType: BookingUserType;
  station: string;
  region: string;
  date: string;
  durationMins: number;
  energyKwh: number;
  revenue: number;
}

export interface GreenCreditsSummary {
  totalCredits: number;
  trendPercent: number;
  renewableShare: number;
  creditsSeries: Array<{ month: string; credits: number }>;
}

export const mockStationOverview: StationOverview = {
  totalStations: 128,
  activeChargers: 482,
  avgUtilization: 67,
  uptimePercent: 98.2,
  offlineStations: 6,
};

export const mockStationBenchmarks: StationBenchmark[] = [
  { label: "Avg Session Time", value: "42 min", subtext: "Target: 40 min" },
  { label: "Energy per Session", value: "26.4 kWh", subtext: "Best: 24.1 kWh" },
  { label: "Utilization Gap", value: "6.2%", subtext: "Across regions" },
];

export const mockAvailabilityByRegion: AvailabilityByRegion[] = [
  { region: "Bengaluru", availability: 96, utilization: 71 },
  { region: "Mumbai", availability: 92, utilization: 66 },
  { region: "Delhi NCR", availability: 94, utilization: 69 },
  { region: "Hyderabad", availability: 90, utilization: 61 },
  { region: "Pune", availability: 95, utilization: 64 },
];

const liveStatusBase: LiveChargerStatus[] = [
  {
    id: "CH-2041",
    station: "Tech Park Station",
    status: "active",
    energyDrawn: 18.2,
    sessionDuration: "32 min",
    queueLength: 1,
    health: "Good",
  },
  {
    id: "CH-1188",
    station: "Mall Road Charging Hub",
    status: "idle",
    energyDrawn: 0.0,
    sessionDuration: "0 min",
    queueLength: 0,
    health: "Good",
  },
  {
    id: "CH-3210",
    station: "Airport Road CS",
    status: "active",
    energyDrawn: 22.5,
    sessionDuration: "48 min",
    queueLength: 2,
    health: "Warning",
  },
  {
    id: "CH-0942",
    station: "Central Plaza CS",
    status: "error",
    energyDrawn: 0.0,
    sessionDuration: "0 min",
    queueLength: 3,
    health: "Critical",
  },
  {
    id: "CH-7732",
    station: "Tech Park Station",
    status: "active",
    energyDrawn: 15.1,
    sessionDuration: "26 min",
    queueLength: 1,
    health: "Good",
  },
  {
    id: "CH-6429",
    station: "Mall Road Charging Hub",
    status: "idle",
    energyDrawn: 0.0,
    sessionDuration: "0 min",
    queueLength: 0,
    health: "Good",
  },
];

export function getLiveStatusSnapshot(): LiveChargerStatus[] {
  return liveStatusBase.map((charger) => {
    const activeBoost = charger.status === "active" ? 1 : 0;
    const energyDelta = activeBoost ? Math.random() * 1.5 : 0;
    const queueDelta = Math.random() > 0.7 ? 1 : 0;
    return {
      ...charger,
      energyDrawn: Math.max(0, parseFloat((charger.energyDrawn + energyDelta).toFixed(1))),
      queueLength: Math.max(0, charger.queueLength + (Math.random() > 0.85 ? -1 : 0) + queueDelta),
    };
  });
}

export const mockUtilizationRevenueTrend: UtilizationRevenuePoint[] = [
  { date: "Feb 20", utilization: 62, revenue: 92_400 },
  { date: "Feb 21", utilization: 64, revenue: 105_800 },
  { date: "Feb 22", utilization: 61, revenue: 88_600 },
  { date: "Feb 23", utilization: 58, revenue: 78_200 },
  { date: "Feb 24", utilization: 66, revenue: 98_500 },
  { date: "Feb 25", utilization: 69, revenue: 112_300 },
  { date: "Feb 26", utilization: 71, revenue: 118_700 },
];

export const mockRegions = ["All Regions", "Bengaluru", "Mumbai", "Delhi NCR", "Hyderabad", "Pune"];

export const mockBookingRecords: BookingRecord[] = [
  { id: "BK-2401", userType: "Fleet", station: "Tech Park Station", region: "Bengaluru", date: "2026-02-26", durationMins: 42, energyKwh: 28.4, revenue: 380 },
  { id: "BK-2402", userType: "B2C", station: "Mall Road Charging Hub", region: "Mumbai", date: "2026-02-26", durationMins: 36, energyKwh: 22.1, revenue: 310 },
  { id: "BK-2403", userType: "Fleet", station: "Airport Road CS", region: "Delhi NCR", date: "2026-02-25", durationMins: 55, energyKwh: 33.2, revenue: 455 },
  { id: "BK-2404", userType: "B2C", station: "Central Plaza CS", region: "Hyderabad", date: "2026-02-25", durationMins: 28, energyKwh: 18.5, revenue: 245 },
  { id: "BK-2405", userType: "Fleet", station: "Tech Park Station", region: "Bengaluru", date: "2026-02-24", durationMins: 48, energyKwh: 30.8, revenue: 420 },
  { id: "BK-2406", userType: "B2C", station: "Mall Road Charging Hub", region: "Mumbai", date: "2026-02-24", durationMins: 40, energyKwh: 25.6, revenue: 355 },
  { id: "BK-2407", userType: "Fleet", station: "Airport Road CS", region: "Delhi NCR", date: "2026-02-23", durationMins: 50, energyKwh: 31.9, revenue: 440 },
  { id: "BK-2408", userType: "B2C", station: "Central Plaza CS", region: "Hyderabad", date: "2026-02-23", durationMins: 35, energyKwh: 21.7, revenue: 295 },
  { id: "BK-2409", userType: "Fleet", station: "Pune Riverfront", region: "Pune", date: "2026-02-22", durationMins: 44, energyKwh: 27.3, revenue: 385 },
  { id: "BK-2410", userType: "B2C", station: "Pune Riverfront", region: "Pune", date: "2026-02-22", durationMins: 31, energyKwh: 19.9, revenue: 270 },
];

export const mockGreenCredits: GreenCreditsSummary = {
  totalCredits: 12_480,
  trendPercent: 9.6,
  renewableShare: 31,
  creditsSeries: [
    { month: "Sep", credits: 1580 },
    { month: "Oct", credits: 1840 },
    { month: "Nov", credits: 1920 },
    { month: "Dec", credits: 2100 },
    { month: "Jan", credits: 2280 },
    { month: "Feb", credits: 2760 },
  ],
};
