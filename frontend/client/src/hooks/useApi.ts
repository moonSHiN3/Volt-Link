import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { mapVehicle, mapStation, mapRecommendation, mapFleetAnalytics, mapSession, mapComplianceLog } from '@/lib/api';
import type {
  Vehicle, ChargingStation, Recommendation, FleetAnalytics, CostDataPoint, UsageDataPoint, Alert, ExtendedVehicle,
  DiscomDashboardInsights, DiscomPowerGeneration, CPOConsumption, DiscomRevenue, DiscomDemandForecastResponse, CPODemandForecast, EnergySource, PaginatedResponse,
  Fleet,
  EnergyCreditAccount, EnergyCreditLedgerResponse, EnergyCreditTransfersResponse,
} from '@/shared/types';

export function useVehicles(fleetId: string = 'FLEET001', page: number = 1, pageSize: number = 20, status?: string) {
  return useQuery<PaginatedResponse<Vehicle>>({
    queryKey: ['/api/v1/fleets', fleetId, 'vehicles', page, pageSize, status],
    queryFn: async () => {
      let url = `/api/v1/fleets/${fleetId}/vehicles?page=${page}&page_size=${pageSize}`;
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

export interface APIConnector {
  id: string;
  connector_type: string;
  power_kw: number;
  status: string;
}

export interface APIEVSE {
  id: string;
  status: string;
  connectors?: APIConnector[];
}

export interface StationDetailResponse {
  id: number;
  name: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  operator_id: string;
  grid_location_id: string;
  evses?: APIEVSE[];
  cpo_tariffs?: { id: string; base_price_per_kwh: number }[];
}

export function useChargingStationDetail(stationId?: string) {
  return useQuery<StationDetailResponse>({
    queryKey: ['/api/v1/charging-stations', stationId],
    enabled: !!stationId,
    queryFn: async () => {
      const res = await fetch(`/api/v1/charging-stations/${stationId}`);
      if (!res.ok) throw new Error('Failed to fetch station detail');
      return res.json();
    },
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
  totalRevenue: { thisWeek: number; lastWeek: number };
  revenuePerSession: { thisWeek: number; lastWeek: number };
  energySold: { thisWeek: number; lastWeek: number };
  avgRate: { thisWeek: number; lastWeek: number };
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

export interface CpoBookingsAnalytics {
  totalBookings: { thisWeek: number; lastWeek: number };
  fleetShare: { thisWeek: number; lastWeek: number };
  consumerShare: { thisWeek: number; lastWeek: number };
  conversionRate: { thisWeek: number; lastWeek: number };
  cancellations: { thisWeek: number; lastWeek: number };
  trafficData: { hour: string; bookings: number }[];
  demandForecast: { date: string; day: string; sessions: number; demand: string }[];
}

export function useCpoBookingsAnalytics() {
  return useQuery<CpoBookingsAnalytics>({
    queryKey: ['/api/v1/cpo/bookings-analytics'],
    queryFn: async () => {
      const res = await fetch('/api/v1/cpo/bookings-analytics');
      if (!res.ok) throw new Error('Failed to fetch CPO bookings analytics');
      const json = await res.json();
      return json?.data as CpoBookingsAnalytics;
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
    gridPeak: number;
    renewablePeak: number;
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
  endTime: string | null;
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
        endTime: s.end_time || null,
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

// User Energy Credits (New unified API)

export function useUserEnergyCreditBalance(userId?: number) {
  return useQuery<EnergyCreditAccount>({
    queryKey: ['/api/v1/users', userId, 'energy-credits', 'balance'],
    enabled: !!userId,
    queryFn: async () => {
      const res = await fetch(`/api/v1/users/${userId}/energy-credits/balance`);
      if (!res.ok) throw new Error('Failed to fetch energy credit balance');
      return res.json();
    }
  });
}

export function useUserEnergyCreditLedger(
  userId?: number,
  page: number = 1,
  pageSize: number = 20,
  filters?: { entry_type?: string; reason?: string; energy_source_id?: string; from?: string; to?: string }
) {
  return useQuery<EnergyCreditLedgerResponse>({
    queryKey: ['/api/v1/users', userId, 'energy-credits', 'ledger', page, pageSize, filters],
    enabled: !!userId,
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
      if (filters?.entry_type) params.append('entry_type', filters.entry_type);
      if (filters?.reason) params.append('reason', filters.reason);
      if (filters?.energy_source_id) params.append('energy_source_id', filters.energy_source_id);
      if (filters?.from) params.append('from', filters.from);
      if (filters?.to) params.append('to', filters.to);
      const res = await fetch(`/api/v1/users/${userId}/energy-credits/ledger?${params}`);
      if (!res.ok) throw new Error('Failed to fetch energy credit ledger');
      return res.json();
    }
  });
}

export function useUserEnergyCreditTransfers(
  userId?: number,
  page: number = 1,
  pageSize: number = 20,
  direction?: 'sent' | 'received'
) {
  return useQuery<EnergyCreditTransfersResponse>({
    queryKey: ['/api/v1/users', userId, 'energy-credits', 'transfers', page, pageSize, direction],
    enabled: !!userId,
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
      if (direction) params.append('direction', direction);
      const res = await fetch(`/api/v1/users/${userId}/energy-credits/transfers?${params}`);
      if (!res.ok) throw new Error('Failed to fetch energy credit transfers');
      return res.json();
    }
  });
}

export function useUserEnergyCreditTransferMutation(userId?: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { to_user_id: number; amount: number; energy_source_id?: string; description?: string }) => {
      if (!userId) throw new Error('User ID is required');
      const res = await fetch(`/api/v1/users/${userId}/energy-credits/transfers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error((e as any).error || 'Failed to transfer credits');
      }
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['/api/v1/users', userId, 'energy-credits'] });
    },
  });
}

export function useUserEnergyCreditSellMutation(userId?: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { amount: number; energy_source_id?: string; description?: string }) => {
      if (!userId) throw new Error('User ID is required');
      const res = await fetch(`/api/v1/users/${userId}/energy-credits/sell`, {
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
      qc.invalidateQueries({ queryKey: ['/api/v1/users', userId, 'energy-credits'] });
    },
  });
}

// Fleets API (valid endpoint)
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
