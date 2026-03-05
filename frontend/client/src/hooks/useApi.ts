import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { mapVehicle, mapStation, mapRecommendation, mapFleetAnalytics, mapSession, mapComplianceLog } from '@/lib/api';
import type {
  Vehicle, ChargingStation, Recommendation, FleetAnalytics, CostDataPoint, UsageDataPoint, Alert, ExtendedVehicle,
  DiscomDashboardInsights, DiscomPowerGeneration, CPOConsumption, DiscomRevenue, DiscomDemandForecastResponse, CPODemandForecast, DiscomCreditSummary, EnergySource, PaginatedResponse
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
    queryKey: ['/api/v1/users', userId, 'bookings'],
    enabled: !!userId,
    queryFn: async () => {
      const res = await fetch(`/api/v1/users/${userId}/bookings`);
      if (!res.ok) throw new Error('Failed to fetch user bookings');
      const json = await res.json();
      return json?.data || [];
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
      const res = await fetch(`/api/v1/discoms/${discomId}/credits`);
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
