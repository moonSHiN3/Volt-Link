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

// Legacy performance mock data; retained only for any non-CPO callers that
// still need the types. Concrete CPO performance screens now use backend
// analytics endpoints instead.

export const mockPerformanceData: PerformanceData = {
  totalSessions: 0,
  energyDispensed: 0,
  avgUtilization: 0,
  greenCredits: 0,
  sessionsTrend: 0,
  energyTrend: 0,
  fleetBookings: 0,
  b2cBookings: 0,
  renewablePercent: 0,
  historicalTrends: [],
  trafficData: [],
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
