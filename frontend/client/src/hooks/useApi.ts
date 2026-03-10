import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { mapVehicle, mapStation, mapRecommendation, mapFleetAnalytics, mapSession, mapComplianceLog } from '@/lib/api';
import type {
  Vehicle, ChargingStation, Recommendation, FleetAnalytics, CostDataPoint, UsageDataPoint, Alert, ExtendedVehicle,
  DiscomDashboardInsights, DiscomPowerGeneration, CPOConsumption, DiscomRevenue, DiscomDemandForecastResponse, CPODemandForecast, DiscomCreditSummary, EnergySource, PaginatedResponse,
  FleetCreditsOverview, FleetCreditsEarnings, FleetCreditsBalance, FleetCreditLedgerEntry, FleetCreditTransfer, FleetCreditApplication,
  Fleet
} from '@/shared/types';

export function useVehicles(page: number = 1, pageSize: number = 20, status?: string) {
  return useQuery<PaginatedResponse<Vehicle>>({
    queryKey: ['/api/v1/vehicles', page, pageSize, status],
    queryFn: async () => {
      let url = `/api/v1/vehicles?page=${page}&page_size=${pageSize}`;
      if (status && status !== 'all') {
        url += `&status=${status}`;
      }
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch vehicles');
      const json = await res.json();
      return {
        data: (json?.data || []).map(mapVehicle),
        pagination: json?.pagination ? {
          page: json.pagination.page,
          pageSize: json.pagination.page_size,
          total: json.pagination.total,
          totalPages: json.pagination.total_pages
        } : { page: 1, pageSize: 20, total: 0, totalPages: 0 }
      };
    }
  });
}

export function useVehicle(id?: string) {
  return useQuery<Vehicle>({
    queryKey: ['/api/v1/vehicles', id],
    enabled: !!id,
    queryFn: async () => {
      const res = await fetch(`/api/v1/vehicles/${id}`);
      if (!res.ok) throw new Error('Failed to fetch vehicle');
      return res.json();
    }
  });
}

export function useChargingStations() {
  return useQuery<ChargingStation[]>({
    queryKey: ['/api/v1/charging-stations'],
    select: (res: any) => (res?.data || []).map(mapStation),
  });
}

// CPO analytics hooks

export interface CpoDashboardAnalytics {
  stationBenchmarks: {
    label: string;
    value: string;
    subtext: string;
  }[];
  availabilityByRegion: {
    region: string;
    availability: number;
    utilization: number;
  }[];
  bookingRecords: {
    id: string;
    userType: 'Fleet' | 'B2C';
    station: string;
    region: string;
    date: string;
    durationMins: number;
    energyKwh: number;
    revenue: number;
  }[];
  greenCreditsSummary: {
    totalCredits: number;
    trendPercent: number;
    renewableShare: number;
    creditsSeries: { month: string; credits: number }[];
  };
}

export function useCpoDashboardAnalytics() {
  return useQuery<CpoDashboardAnalytics>({
    queryKey: ['/api/v1/cpo/dashboard-analytics'],
    queryFn: async () => {
      const res = await fetch('/api/v1/cpo/dashboard-analytics');
      if (!res.ok) throw new Error('Failed to fetch CPO dashboard analytics');
      const json = await res.json();
      return json?.data as CpoDashboardAnalytics;
    },
  });
}

export interface CpoPerformanceAnalytics {
  totalSessions: number;
  energyDispensed: number;
  avgUtilization: number;
  greenCredits: number;
  sessionsTrend: number;
  energyTrend: number;
  fleetBookings: number;
  b2cBookings: number;
  renewablePercent: number;
  historicalTrends: {
    date: string;
    sessions: number;
    energy: number;
    utilization: number;
    peakHour: string;
  }[];
  trafficData: {
    hour: string;
    sessions: number;
    energy: number;
  }[];
}

export function useCpoPerformanceAnalytics(filters?: { dateRange?: string; station?: string; bookingType?: string }) {
  // For now we ignore filters server-side and keep the same single payload
  return useQuery<CpoPerformanceAnalytics>({
    queryKey: ['/api/v1/cpo/performance-analytics'],
    queryFn: async () => {
      const res = await fetch('/api/v1/cpo/performance-analytics');
      if (!res.ok) throw new Error('Failed to fetch CPO performance analytics');
      const json = await res.json();
      return json?.data as CpoPerformanceAnalytics;
    },
  });
}

export interface CpoRevenueAnalytics {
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
  topStations: { name: string; revenue: number }[];
  revenueTrendData: { day: string; revenue: number }[];
  demandForecast: {
    date: string;
    day: string;
    sessions: number;
    demand: 'Low' | 'Medium' | 'High';
  }[];
}

export function useCpoRevenueAnalytics(filters?: { dateRange?: string; station?: string }) {
  // Filters are client-side only for now; server returns a canonical payload
  return useQuery<CpoRevenueAnalytics>({
    queryKey: ['/api/v1/cpo/revenue-analytics'],
    queryFn: async () => {
      const res = await fetch('/api/v1/cpo/revenue-analytics');
      if (!res.ok) throw new Error('Failed to fetch CPO revenue analytics');
      const json = await res.json();
      return json?.data as CpoRevenueAnalytics;
    },
  });
}

export interface CpoPricingBase {
  current: {
    acGrid: number;
    acRenewable: number;
    dcGrid: number;
    dcRenewable: number;
  };
  discomRates: {
    grid: number;
    renewable: number;
    peakSurcharge: number;
  };
}

export function useCpoPricingBase() {
  return useQuery<CpoPricingBase>({
    queryKey: ['/api/v1/cpo/pricing-base'],
    queryFn: async () => {
      const res = await fetch('/api/v1/cpo/pricing-base');
      if (!res.ok) throw new Error('Failed to fetch CPO pricing base');
      const json = await res.json();
      return json?.data as CpoPricingBase;
    },
  });
}

export function useRecommendations(vehicleId?: string) {
  return useQuery<Recommendation[]>({
    queryKey: ['/api/v1/vehicles', vehicleId, 'recommendations'],
    enabled: !!vehicleId,
    queryFn: async () => {
      const res = await fetch(`/api/v1/vehicles/${vehicleId}/recommendations`);
      if (!res.ok) throw new Error('Failed to fetch recommendations');
      return res.json();
    },
    select: (res: any) => (res?.data || []).map(mapRecommendation),
  });
}

export function useUserBookings(userId?: number) {
  return useQuery<any[]>({
    queryKey: ['/api/v1/bookings', { user_id: userId }],
    enabled: !!userId,
    queryFn: async () => {
      const res = await fetch(`/api/v1/bookings?user_id=${userId}`);
      if (!res.ok) throw new Error('Failed to fetch user bookings');
      const json = await res.json();
      return json?.data ?? [];
    }
  });
}

export function useUserComplianceLogs(userId?: number) {
  return useQuery<any[]>({
    queryKey: ['/api/v1/users', userId, 'compliance-logs'],
    enabled: !!userId,
    queryFn: async () => {
      const res = await fetch(`/api/v1/users/${userId}/compliance-logs`);
      if (!res.ok) throw new Error('Failed to fetch compliance logs');
      const json = await res.json();
      return json?.data || [];
    }
  });
}

export function useFleetAnalytics(fleetId: string = 'FLEET001') {
  return useQuery<FleetAnalytics>({
    queryKey: ['/api/v1/fleets', fleetId, 'analytics'],
    select: (data: any) => mapFleetAnalytics(data),
  });
}

export function useActionRecommendations(fleetId: string = 'FLEET001') {
  return useQuery<any[]>({
    queryKey: ['/api/v1/fleets', fleetId, 'action-recommendations'],
    queryFn: async () => {
      const res = await fetch(`/api/v1/fleets/${fleetId}/action-recommendations`);
      if (!res.ok) throw new Error('Failed to fetch action recommendations');
      return res.json();
    },
    select: (res: any) => (res?.data || []).map((item: any) => ({
      ...item,
      id: item.id,
      priority: item.priority,
      type: item.type,
      vehicleId: item.vehicleId,
      title: item.title,
      description: item.description,
      context: item.contextDataObj?.context || item.contextData || "",
      actions: item.actions || [],
    })),
  });
}

export function useDrivers() {
  return useQuery<any[]>({
    queryKey: ['/api/v1/users?role=DRIVER'],
    select: (res: any) => (res?.data || []).map((d: any) => ({
      id: d.id,
      name: d.name,
      email: d.email,
      role: d.role,
      isActive: d.is_active,
    })),
  });
}

export function useSessions(fleetId: string = 'FLEET001') {
  return useQuery<any[]>({
    queryKey: ['/api/v1/fleets', fleetId, 'sessions'],
    queryFn: async () => {
      const res = await fetch(`/api/v1/fleets/${fleetId}/sessions`);
      if (!res.ok) throw new Error('Failed to fetch sessions');
      return res.json();
    },
    select: (res: any) => (res?.data || []).map(mapSession),
  });
}

export function useCosts(fleetId: string = 'FLEET001', filters?: { startDate?: string, endDate?: string }) {
  return useQuery<CostDataPoint[]>({
    queryKey: ['/api/v1/fleets', fleetId, 'costs', filters],
    queryFn: async () => {
      let url = `/api/v1/fleets/${fleetId}/costs`;
      const params = new URLSearchParams();
      if (filters?.startDate) params.append('start_date', filters.startDate);
      if (filters?.endDate) params.append('end_date', filters.endDate);
      params.append('page_size', '1000');
      const str = params.toString();
      if (str) url += `?${str}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch costs');
      const json = await res.json();
      return json?.data || [];
    }
  });
}

export function useUsage(fleetId: string = 'FLEET001', filters?: { startDate?: string, endDate?: string }) {
  return useQuery<UsageDataPoint[]>({
    queryKey: ['/api/v1/fleets', fleetId, 'usage', filters],
    queryFn: async () => {
      let url = `/api/v1/fleets/${fleetId}/usage`;
      const params = new URLSearchParams();
      if (filters?.startDate) params.append('start_date', filters.startDate);
      if (filters?.endDate) params.append('end_date', filters.endDate);
      params.append('page_size', '1000');
      const str = params.toString();
      if (str) url += `?${str}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch usage');
      const json = await res.json();
      return json?.data || [];
    }
  });
}

export interface FleetSession {
  id: string;
  vehicleId: number;
  vehicleMake: string;
  vehicleEfficiency: number;
  startTime: string;
  kwh: number;
  totalCost: number;
  stationName: string;
  status: string;
}

export function useFleetSessions(fleetId: string = 'FLEET001', filters?: { startDate?: string, endDate?: string }, options?: { enabled?: boolean }) {
  return useQuery<FleetSession[]>({
    queryKey: ['/api/v1/fleets', fleetId, 'sessions', filters],
    enabled: options?.enabled !== false,
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.startDate) params.append('start_date', filters.startDate);
      if (filters?.endDate) params.append('end_date', filters.endDate);
      params.append('page_size', '2000');
      const url = `/api/v1/fleets/${fleetId}/sessions?${params.toString()}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch sessions');
      const json = await res.json();
      return (json?.data || []).map((s: any) => ({
        id: s.id,
        vehicleId: s.vehicle_id || 0,
        vehicleMake: s.vehicle?.make || '',
        vehicleEfficiency: s.vehicle?.efficiency_km_per_kwh || 0,
        startTime: s.start_time,
        kwh: s.kwh || 0,
        totalCost: s.total_cost || 0,
        stationName: s.station_name || '',
        status: s.status || '',
      }));
    }
  });
}

export function useAlerts(fleetId: string = 'FLEET001') {
  return useQuery<Alert[]>({
    queryKey: ['/api/v1/fleets', fleetId, 'alerts'],
    queryFn: async () => {
      const res = await fetch(`/api/v1/fleets/${fleetId}/alerts`);
      if (!res.ok) throw new Error('Failed to fetch alerts');
      const json = await res.json();
      return json?.data || [];
    }
  });
}

export function useMarkAlertRead(fleetId: string = 'FLEET001') {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/v1/fleets/${fleetId}/alerts/${id}/read`, {
        method: 'PATCH',
      });
      if (!res.ok) throw new Error('Failed to mark alert read');
      // response body is not critical; may be empty
      try {
        return await res.json();
      } catch {
        return null;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/v1/fleets', fleetId, 'alerts'] });
    },
  });
}

export function useMarkAllAlertsRead(fleetId: string = 'FLEET001') {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/v1/fleets/${fleetId}/alerts/read-all`, {
        method: 'PATCH',
      });
      if (!res.ok) throw new Error('Failed to mark all alerts read');
      try {
        return await res.json();
      } catch {
        return null;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/v1/fleets', fleetId, 'alerts'] });
    },
  });
}

export function useExtendedVehicle(id?: string) {
  return useQuery<ExtendedVehicle>({
    queryKey: ['/api/v1/vehicles', id, 'extended'],
    enabled: !!id,
    queryFn: async () => {
      const res = await fetch(`/api/v1/vehicles/${id}/extended`);
      if (!res.ok) throw new Error('Failed to fetch extended vehicle');
      const json = await res.json();
      const raw: any = json?.data || {};
      return {
        ...raw,
        // Map backend snake_case to frontend camelCase
        licensePlate: raw.licensePlate ?? raw.license_plate ?? "",
      } as ExtendedVehicle;
    }
  });
}

export function useFleetComplianceLogs(
  fleetId: string = 'FLEET001',
  page: number = 1,
  pageSize: number = 20,
  status?: string,
  startDate?: string,
  endDate?: string
) {
  return useQuery<PaginatedResponse<any>>({
    queryKey: ['/api/v1/fleets', fleetId, 'compliance-logs', page, pageSize, status, startDate, endDate],
    queryFn: async () => {
      let url = `/api/v1/fleets/${fleetId}/compliance-logs?page=${page}&page_size=${pageSize}`;
      if (status && status !== 'all') {
        url += `&status=${status}`;
      }
      if (startDate) {
        url += `&start_date=${startDate}`;
      }
      if (endDate) {
        url += `&end_date=${endDate}`;
      }
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch compliance logs');
      const json = await res.json();
      return {
        data: (json?.data || []).map(mapComplianceLog),
        pagination: json?.pagination ? {
          page: json.pagination.page,
          pageSize: json.pagination.page_size,
          total: json.pagination.total,
          totalPages: json.pagination.total_pages
        } : { page: 1, pageSize: 20, total: 0, totalPages: 0 }
      };
    }
  });
}

export interface DiscomFilters {
  source_id?: string;
  grid_id?: string;
  cpo_id?: string;
  start_date?: string;
  end_date?: string;
  page_size?: number;
}

const buildQueryString = (filters?: DiscomFilters) => {
  if (!filters) return '';
  const params = new URLSearchParams();
  if (filters.source_id) params.append('source_id', filters.source_id);
  if (filters.grid_id) params.append('grid_id', filters.grid_id);
  if (filters.cpo_id) params.append('cpo_id', filters.cpo_id);
  if (filters.start_date) params.append('start_date', filters.start_date);
  if (filters.end_date) params.append('end_date', filters.end_date);
  const str = params.toString();
  return str ? `?${str}` : '';
}

export function useDiscomDashboard(discomId: string = 'DISCOM001', filters?: DiscomFilters) {
  return useQuery<DiscomDashboardInsights>({
    queryKey: ['/api/v1/discoms', discomId, 'dashboard', filters],
    queryFn: async () => {
      const res = await fetch(`/api/v1/discoms/${discomId}/dashboard${buildQueryString(filters)}`);
      if (!res.ok) throw new Error('Failed to fetch dashboard');
      return res.json();
    }
  });
}

export function useDiscomPowerGeneration(discomId: string = 'DISCOM001', filters?: DiscomFilters) {
  return useQuery<DiscomPowerGeneration[]>({
    queryKey: ['/api/v1/discoms', discomId, 'power-generation', filters],
    queryFn: async () => {
      const qs = buildQueryString({ ...filters, page_size: 1000 });
      const res = await fetch(`/api/v1/discoms/${discomId}/power-generation${qs}`);
      if (!res.ok) throw new Error('Failed to fetch generation');
      const json = await res.json();
      return json?.data || [];
    }
  });
}

export function useDiscomConsumption(discomId: string = 'DISCOM001', filters?: DiscomFilters) {
  return useQuery<CPOConsumption[]>({
    queryKey: ['/api/v1/discoms', discomId, 'consumption', filters],
    queryFn: async () => {
      const qs = buildQueryString({ ...filters, page_size: 1000 });
      const res = await fetch(`/api/v1/discoms/${discomId}/consumption${qs}`);
      if (!res.ok) throw new Error('Failed to fetch consumption');
      const json = await res.json();
      return json?.data || [];
    }
  });
}

export function useDiscomRevenue(discomId: string = 'DISCOM001', filters?: DiscomFilters) {
  return useQuery<DiscomRevenue[]>({
    queryKey: ['/api/v1/discoms', discomId, 'revenue', filters],
    queryFn: async () => {
      const qs = buildQueryString({ ...filters, page_size: 1000 });
      const res = await fetch(`/api/v1/discoms/${discomId}/revenue${qs}`);
      if (!res.ok) throw new Error('Failed to fetch revenue');
      const json = await res.json();
      return json?.data || [];
    }
  });
}

export function useDiscomDemandForecast(discomId: string = 'DISCOM001') {
  return useQuery<DiscomDemandForecastResponse>({
    queryKey: ['/api/v1/discoms', discomId, 'demand-forecast'],
    queryFn: async () => {
      const res = await fetch(`/api/v1/discoms/${discomId}/demand-forecast`);
      if (!res.ok) throw new Error('Failed to fetch forecast');
      return res.json();
    }
  });
}

export function useStationForecast(
  stationId?: number,
  horizon: '7d' | '30d' | '3m' = '7d',
) {
  const horizonDays = horizon === '7d' ? 7 : horizon === '30d' ? 30 : 90;

  return useQuery<CPODemandForecast[]>({
    queryKey: ['/api/v1/charging-stations', stationId, 'forecast', horizon],
    enabled: !!stationId,
    queryFn: async () => {
      const res = await fetch(`/api/v1/charging-stations/${stationId}/forecast?horizon_days=${horizonDays}&page_size=1000`);
      if (!res.ok) throw new Error('Failed to fetch station forecast');
      const json = await res.json();
      return json?.data || [];
    },
  });
}

export function useDiscomCredits(discomId: string = 'DISCOM001') {
  return useQuery<DiscomCreditSummary[]>({
    queryKey: ['/api/v1/discoms', discomId, 'credits'],
    queryFn: async () => {
      const res = await fetch(`/api/v1/discoms/${discomId}/credit`);
      if (!res.ok) throw new Error('Failed to fetch credits');
      return res.json();
    }
  });
}

export function useEnergySources() {
  return useQuery<EnergySource[]>({
    queryKey: ['/api/v1/energy-sources'],
    queryFn: async () => {
      const res = await fetch('/api/v1/energy-sources');
      if (!res.ok) throw new Error('Failed to fetch energy sources');
      const json = await res.json();
      return json?.data || [];
    }
  });
}

// Fleet ONDC Credits Dashboard
const FLEET_ID = 'FLEET001';

export interface FleetBalanceRow {
  fleet_id: string;
  fleet_name: string;
  current_balance: number;
  available_balance: number;
}

export function useFleetBalances() {
  return useQuery<FleetBalanceRow[]>({
    queryKey: ['/api/v1/credits/fleet-balances'],
    queryFn: async () => {
      const res = await fetch('/api/v1/credits/fleet-balances');
      if (!res.ok) throw new Error('Failed to fetch fleet balances');
      return res.json();
    },
  });
}

export function useFleets(pageSize: number = 100) {
  return useQuery<PaginatedResponse<Fleet>>({
    queryKey: ['/api/v1/fleets', pageSize],
    queryFn: async () => {
      const res = await fetch(`/api/v1/fleets?page=1&page_size=${pageSize}`);
      if (!res.ok) throw new Error('Failed to fetch fleets');
      const json = await res.json();
      return {
        data: json?.data || [],
        pagination: json?.pagination || { page: 1, pageSize, total: json?.pagination?.total ?? 0, totalPages: json?.pagination?.total_pages ?? 1 },
      };
    },
  });
}

export function useFleetCreditsOverview(fleetId: string = FLEET_ID) {
  return useQuery<FleetCreditsOverview>({
    queryKey: ['/api/v1/fleets', fleetId, 'credits', 'overview'],
    queryFn: async () => {
      const res = await fetch(`/api/v1/fleets/${fleetId}/credits/overview`);
      if (!res.ok) throw new Error('Failed to fetch credits overview');
      return res.json();
    }
  });
}

export function useFleetCreditsEarnings(fleetId: string = FLEET_ID, startDate?: string, endDate?: string) {
  return useQuery<FleetCreditsEarnings>({
    queryKey: ['/api/v1/fleets', fleetId, 'credits', 'earnings', startDate, endDate],
    queryFn: async () => {
      let url = `/api/v1/fleets/${fleetId}/credits/earnings`;
      const params = new URLSearchParams();
      if (startDate) params.append('start_date', startDate);
      if (endDate) params.append('end_date', endDate);
      const str = params.toString();
      if (str) url += `?${str}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch credits earnings');
      return res.json();
    }
  });
}

export function useFleetSessionCredits(
  fleetId: string = FLEET_ID,
  page: number = 1,
  pageSize: number = 20,
  filters?: { vehicle_id?: string; station?: string; from?: string; to?: string }
) {
  return useQuery<PaginatedResponse<FleetSessionCredit>>({
    queryKey: ['/api/v1/fleets', fleetId, 'credits', 'sessions', page, pageSize, filters],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
      if (filters?.vehicle_id) params.append('vehicle_id', filters.vehicle_id);
      if (filters?.station) params.append('station', filters.station);
      if (filters?.from) params.append('from', filters.from);
      if (filters?.to) params.append('to', filters.to);
      const res = await fetch(`/api/v1/fleets/${fleetId}/credits/sessions?${params}`);
      if (!res.ok) throw new Error('Failed to fetch session credits');
      const json = await res.json();
      return {
        data: (json?.data || []).map((s: any) => ({
          ...s,
          start_time: s.start_time,
          credits_earned: s.credits_earned ?? 0,
          vehicle: s.vehicle,
        })),
        pagination: json?.pagination ? {
          page: json.pagination.page,
          pageSize: json.pagination.page_size,
          total: json.pagination.total,
          totalPages: json.pagination.total_pages,
        } : { page: 1, pageSize: 20, total: 0, totalPages: 0 },
      };
    }
  });
}

export function useFleetCreditsBalance(fleetId: string = FLEET_ID, days: number = 30) {
  return useQuery<FleetCreditsBalance>({
    queryKey: ['/api/v1/fleets', fleetId, 'credits', 'balance', days],
    queryFn: async () => {
      const res = await fetch(`/api/v1/fleets/${fleetId}/credits/balance?days=${days}`);
      if (!res.ok) throw new Error('Failed to fetch credits balance');
      return res.json();
    }
  });
}

export function useFleetCreditsLedger(
  fleetId: string = FLEET_ID,
  page: number = 1,
  pageSize: number = 20,
  filters?: { type?: string; from?: string; to?: string }
) {
  return useQuery<PaginatedResponse<FleetCreditLedgerEntry>>({
    queryKey: ['/api/v1/fleets', fleetId, 'credits', 'ledger', page, pageSize, filters],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
      if (filters?.type) params.append('type', filters.type);
      if (filters?.from) params.append('from', filters.from);
      if (filters?.to) params.append('to', filters.to);
      const res = await fetch(`/api/v1/fleets/${fleetId}/credits/ledger?${params}`);
      if (!res.ok) throw new Error('Failed to fetch ledger');
      const json = await res.json();
      return {
        data: json?.data || [],
        pagination: json?.pagination ? {
          page: json.pagination.page,
          pageSize: json.pagination.page_size,
          total: json.pagination.total,
          totalPages: json.pagination.total_pages,
        } : { page: 1, pageSize: 20, total: 0, totalPages: 0 },
      };
    }
  });
}

export function useFleetCreditsTransfers(fleetId: string = FLEET_ID, page: number = 1, pageSize: number = 20) {
  return useQuery<PaginatedResponse<FleetCreditTransfer>>({
    queryKey: ['/api/v1/fleets', fleetId, 'credits', 'transfers', page, pageSize],
    queryFn: async () => {
      const res = await fetch(`/api/v1/fleets/${fleetId}/credits/transfers?page=${page}&page_size=${pageSize}`);
      if (!res.ok) throw new Error('Failed to fetch transfers');
      const json = await res.json();
      return {
        data: json?.data || [],
        pagination: json?.pagination || { page: 1, pageSize: 20, total: 0, totalPages: 0 },
      };
    }
  });
}

export function useFleetCreditsApplications(fleetId: string = FLEET_ID, page: number = 1, pageSize: number = 20) {
  return useQuery<PaginatedResponse<FleetCreditApplication>>({
    queryKey: ['/api/v1/fleets', fleetId, 'credits', 'applications', page, pageSize],
    queryFn: async () => {
      const res = await fetch(`/api/v1/fleets/${fleetId}/credits/applications?page=${page}&page_size=${pageSize}`);
      if (!res.ok) throw new Error('Failed to fetch applications');
      const json = await res.json();
      return {
        data: json?.data || [],
        pagination: json?.pagination || { page: 1, pageSize: 20, total: 0, totalPages: 0 },
      };
    }
  });
}

export function useFleetCreditsMarketRate(fleetId: string = FLEET_ID) {
  return useQuery<{ rate_per_credit: number; currency: string }>({
    queryKey: ['/api/v1/fleets', fleetId, 'credits', 'market-rate'],
    queryFn: async () => {
      const res = await fetch(`/api/v1/fleets/${fleetId}/credits/market-rate`);
      if (!res.ok) throw new Error('Failed to fetch market rate');
      return res.json();
    }
  });
}

export function useFleetCreditsEarnMutation(fleetId: string = FLEET_ID) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { session_id: string; amount: number; cpo_id?: string; description?: string }) => {
      const res = await fetch(`/api/v1/fleets/${fleetId}/credits/earn`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error((e as any).error || 'Failed to record credits');
      }
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['/api/v1/fleets', fleetId, 'credits'] });
    },
  });
}

export function useFleetCreditsApplyMutation(fleetId: string = FLEET_ID) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { amount: number; session_id?: string; recharge_ref?: string; business_rule?: string }) => {
      const res = await fetch(`/api/v1/fleets/${fleetId}/credits/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error((e as any).error || 'Failed to apply credits');
      }
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['/api/v1/fleets', fleetId, 'credits'] });
    },
  });
}

export function useFleetCreditsTransferMutation(fleetId: string = FLEET_ID) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { to_fleet_id: string; amount: number; description?: string; from_vehicle_id?: number; to_vehicle_id?: number }) => {
      const res = await fetch(`/api/v1/fleets/${fleetId}/credits/transfer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error((e as any).error || 'Failed to transfer');
      }
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['/api/v1/fleets', fleetId, 'credits'] });
    },
  });
}

export function useFleetCreditsSellMutation(fleetId: string = FLEET_ID) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { amount: number; description?: string }) => {
      const res = await fetch(`/api/v1/fleets/${fleetId}/credits/sell`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error((e as any).error || 'Failed to sell credits');
      }
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['/api/v1/fleets', fleetId, 'credits'] });
    },
  });
}

export function getFleetCreditsLedgerExportUrl(fleetId: string = FLEET_ID, from?: string, to?: string): string {
  const params = new URLSearchParams();
  if (from) params.append('from', from);
  if (to) params.append('to', to);
  const q = params.toString();
  return `/api/v1/fleets/${fleetId}/credits/ledger/export${q ? `?${q}` : ''}`;
}
