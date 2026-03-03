export interface HistoricalTrend {
  date: string;
  sessions: number;
  energy: number;
  utilization: number;
  peakHour: string;
}

export interface TrafficDataPoint {
  hour: string;
  sessions: number;
  energy: number;
}

export interface PerformanceData {
  totalSessions: number;
  energyDispensed: number;
  avgUtilization: number;
  greenCredits: number;
  sessionsTrend: number;
  energyTrend: number;
  fleetBookings: number;
  b2cBookings: number;
  renewablePercent: number;
  historicalTrends: HistoricalTrend[];
  trafficData: TrafficDataPoint[];
}

export const mockPerformanceData: PerformanceData = {
  totalSessions: 1847,
  energyDispensed: 12485,
  avgUtilization: 68,
  greenCredits: 3745,
  sessionsTrend: 12,
  energyTrend: 8,
  fleetBookings: 65,
  b2cBookings: 35,
  renewablePercent: 28,
  historicalTrends: [
    { date: "Feb 26, 2026", sessions: 156, energy: 1024.5, utilization: 72, peakHour: "6:00 PM – 8:00 PM" },
    { date: "Feb 25, 2026", sessions: 142, energy: 956.8, utilization: 68, peakHour: "5:00 PM – 7:00 PM" },
    { date: "Feb 24, 2026", sessions: 138, energy: 891.2, utilization: 65, peakHour: "6:00 PM – 8:00 PM" },
    { date: "Feb 23, 2026", sessions: 125, energy: 812.3, utilization: 61, peakHour: "12:00 PM – 2:00 PM" },
    { date: "Feb 22, 2026", sessions: 118, energy: 767.4, utilization: 58, peakHour: "11:00 AM – 1:00 PM" },
    { date: "Feb 21, 2026", sessions: 145, energy: 945.6, utilization: 70, peakHour: "5:00 PM – 7:00 PM" },
    { date: "Feb 20, 2026", sessions: 152, energy: 998.7, utilization: 73, peakHour: "6:00 PM – 8:00 PM" },
  ],
  trafficData: [
    { hour: "6 AM", sessions: 8, energy: 52 },
    { hour: "7 AM", sessions: 12, energy: 78 },
    { hour: "8 AM", sessions: 22, energy: 145 },
    { hour: "9 AM", sessions: 35, energy: 228 },
    { hour: "10 AM", sessions: 28, energy: 182 },
    { hour: "11 AM", sessions: 24, energy: 156 },
    { hour: "12 PM", sessions: 30, energy: 195 },
    { hour: "1 PM", sessions: 32, energy: 208 },
    { hour: "2 PM", sessions: 26, energy: 169 },
    { hour: "3 PM", sessions: 20, energy: 130 },
    { hour: "4 PM", sessions: 25, energy: 163 },
    { hour: "5 PM", sessions: 38, energy: 247 },
    { hour: "6 PM", sessions: 45, energy: 293 },
    { hour: "7 PM", sessions: 42, energy: 273 },
    { hour: "8 PM", sessions: 35, energy: 228 },
    { hour: "9 PM", sessions: 22, energy: 143 },
    { hour: "10 PM", sessions: 14, energy: 91 },
    { hour: "11 PM", sessions: 8, energy: 52 },
  ],
};

export interface PerformanceStats {
  totalSessions: number;
  energyDispensed: number;
  avgUtilization: number;
  greenCredits: number;
  sessionsTrend: number;
  energyTrend: number;
  fleetBookings: number;
  b2cBookings: number;
  renewablePercent: number;
}

export function filterPerformanceData(
  data: PerformanceData,
  filters: { dateRange: string; station: string; bookingType: string }
): PerformanceData {
  let adjusted = { ...data, historicalTrends: [...data.historicalTrends], trafficData: [...data.trafficData] };

  if (filters.dateRange === "today") {
    adjusted.historicalTrends = adjusted.historicalTrends.slice(0, 1);
    adjusted.totalSessions = adjusted.historicalTrends[0]?.sessions ?? 0;
    adjusted.energyDispensed = Math.round(adjusted.historicalTrends[0]?.energy ?? 0);
  } else if (filters.dateRange === "last-30-days") {
    adjusted.totalSessions = Math.round(data.totalSessions * 4.2);
    adjusted.energyDispensed = Math.round(data.energyDispensed * 4.2);
  } else if (filters.dateRange === "last-90-days") {
    adjusted.totalSessions = Math.round(data.totalSessions * 12.5);
    adjusted.energyDispensed = Math.round(data.energyDispensed * 12.5);
  } else if (filters.dateRange === "all-time") {
    adjusted.totalSessions = Math.round(data.totalSessions * 52);
    adjusted.energyDispensed = Math.round(data.energyDispensed * 52);
  }

  if (filters.station !== "all") {
    adjusted.totalSessions = Math.round(adjusted.totalSessions * 0.25);
    adjusted.energyDispensed = Math.round(adjusted.energyDispensed * 0.25);
    adjusted.historicalTrends = adjusted.historicalTrends.map((t) => ({
      ...t,
      sessions: Math.round(t.sessions * 0.25),
      energy: parseFloat((t.energy * 0.25).toFixed(1)),
    }));
    adjusted.trafficData = adjusted.trafficData.map((t) => ({
      ...t,
      sessions: Math.round(t.sessions * 0.25),
      energy: Math.round(t.energy * 0.25),
    }));
  }

  if (filters.bookingType === "fleet") {
    adjusted.totalSessions = Math.round(adjusted.totalSessions * 0.65);
    adjusted.energyDispensed = Math.round(adjusted.energyDispensed * 0.65);
  } else if (filters.bookingType === "b2c") {
    adjusted.totalSessions = Math.round(adjusted.totalSessions * 0.35);
    adjusted.energyDispensed = Math.round(adjusted.energyDispensed * 0.35);
  }

  return adjusted;
}

export function calculatePerformanceStats(data: PerformanceData): PerformanceStats {
  return {
    totalSessions: data.totalSessions,
    energyDispensed: data.energyDispensed,
    avgUtilization: data.avgUtilization,
    greenCredits: data.greenCredits,
    sessionsTrend: data.sessionsTrend,
    energyTrend: data.energyTrend,
    fleetBookings: data.fleetBookings,
    b2cBookings: data.b2cBookings,
    renewablePercent: data.renewablePercent,
  };
}
