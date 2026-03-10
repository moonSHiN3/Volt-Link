export interface RevenueData {
  totalRevenue: number;
  avgUtilization: number;
  energySold: number;
  avgRate: number;
  revenueTrend: number;
  energyTrend: number;
  peakSessions: number;
  peakRevenue: number;
  peakRate: number;
  offPeakSessions: number;
  offPeakRevenue: number;
  offPeakRate: number;
  topStations: Array<{ name: string; revenue: number }>;
  revenueTrendData: Array<{ day: string; revenue: number }>;
  demandForecast: Array<{
    date: string;
    day: string;
    sessions: number;
    demand: "Low" | "Medium" | "High";
  }>;
}

export interface RevenueStats {
  totalRevenue: number;
  avgUtilization: number;
  energySold: number;
  avgRate: number;
  revenueTrend: number;
  energyTrend: number;
  peakSessions: number;
  peakRevenue: number;
  peakRate: number;
  offPeakSessions: number;
  offPeakRevenue: number;
  offPeakRate: number;
}

// Legacy revenue mock data; CPO revenue/utilization screens now use backend
// analytics endpoints. We keep a zeroed-out shape so that any remaining
// non-CPO callers can safely import the module.

export const mockRevenueData: RevenueData = {
  totalRevenue: 0,
  avgUtilization: 0,
  energySold: 0,
  avgRate: 0,
  revenueTrend: 0,
  energyTrend: 0,
  peakSessions: 0,
  peakRevenue: 0,
  peakRate: 0,
  offPeakSessions: 0,
  offPeakRevenue: 0,
  offPeakRate: 0,
  topStations: [],
  revenueTrendData: [],
  demandForecast: [],
};

export function filterRevenueData(
  data: RevenueData,
  filters: { dateRange: string; station: string }
): RevenueData {
  let adjusted = { ...data, topStations: [...data.topStations], revenueTrendData: [...data.revenueTrendData] };

  if (filters.dateRange === "last-month") {
    adjusted.totalRevenue = Math.round(data.totalRevenue * 0.92);
    adjusted.energySold = Math.round(data.energySold * 0.92);
    adjusted.revenueTrend = -3;
    adjusted.energyTrend = -2;
    adjusted.revenueTrendData = adjusted.revenueTrendData.map((d) => ({
      ...d,
      revenue: Math.round(d.revenue * 0.92),
    }));
  } else if (filters.dateRange === "last-3-months") {
    adjusted.totalRevenue = Math.round(data.totalRevenue * 2.8);
    adjusted.energySold = Math.round(data.energySold * 2.8);
  } else if (filters.dateRange === "last-6-months") {
    adjusted.totalRevenue = Math.round(data.totalRevenue * 5.5);
    adjusted.energySold = Math.round(data.energySold * 5.5);
  } else if (filters.dateRange === "this-year") {
    adjusted.totalRevenue = Math.round(data.totalRevenue * 10);
    adjusted.energySold = Math.round(data.energySold * 10);
  }

  if (filters.station !== "all") {
    const stationEntry = data.topStations.find((s) => s.name === filters.station);
    const ratio = stationEntry ? stationEntry.revenue / data.totalRevenue : 0.3;
    adjusted.totalRevenue = Math.round(adjusted.totalRevenue * ratio);
    adjusted.energySold = Math.round(adjusted.energySold * ratio);
    adjusted.peakRevenue = Math.round(data.peakRevenue * ratio);
    adjusted.offPeakRevenue = Math.round(data.offPeakRevenue * ratio);
    adjusted.peakSessions = Math.round(data.peakSessions * ratio);
    adjusted.offPeakSessions = Math.round(data.offPeakSessions * ratio);
    adjusted.revenueTrendData = adjusted.revenueTrendData.map((d) => ({
      ...d,
      revenue: Math.round(d.revenue * ratio),
    }));
  }

  return adjusted;
}

export function calculateRevenueStats(data: RevenueData): RevenueStats {
  return {
    totalRevenue: data.totalRevenue,
    avgUtilization: data.avgUtilization,
    energySold: data.energySold,
    avgRate: data.avgRate,
    revenueTrend: data.revenueTrend,
    energyTrend: data.energyTrend,
    peakSessions: data.peakSessions,
    peakRevenue: data.peakRevenue,
    peakRate: data.peakRate,
    offPeakSessions: data.offPeakSessions,
    offPeakRevenue: data.offPeakRevenue,
    offPeakRate: data.offPeakRate,
  };
}
