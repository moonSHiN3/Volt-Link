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

export const mockRevenueData: RevenueData = {
  totalRevenue: 2847560,
  avgUtilization: 68,
  energySold: 284756,
  avgRate: 10.0,
  revenueTrend: 15,
  energyTrend: 12,
  peakSessions: 845,
  peakRevenue: 1520000,
  peakRate: 12.5,
  offPeakSessions: 432,
  offPeakRevenue: 745000,
  offPeakRate: 8.5,
  topStations: [
    { name: "Tech Park Station", revenue: 845000 },
    { name: "Mall Road Charging Hub", revenue: 720000 },
    { name: "Airport Road CS", revenue: 658000 },
    { name: "Central Plaza CS", revenue: 524560 },
  ],
  revenueTrendData: [
    { day: "Feb 20", revenue: 92400 },
    { day: "Feb 21", revenue: 105800 },
    { day: "Feb 22", revenue: 88600 },
    { day: "Feb 23", revenue: 78200 },
    { day: "Feb 24", revenue: 98500 },
    { day: "Feb 25", revenue: 112300 },
    { day: "Feb 26", revenue: 118700 },
  ],
  demandForecast: [
    { date: "Feb 27", day: "Thursday", sessions: 165, demand: "High" },
    { date: "Feb 28", day: "Friday", sessions: 178, demand: "High" },
    { date: "Mar 01", day: "Saturday", sessions: 142, demand: "Medium" },
    { date: "Mar 02", day: "Sunday", sessions: 125, demand: "Low" },
    { date: "Mar 03", day: "Monday", sessions: 158, demand: "Medium" },
    { date: "Mar 04", day: "Tuesday", sessions: 162, demand: "Medium" },
    { date: "Mar 05", day: "Wednesday", sessions: 170, demand: "High" },
  ],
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
