import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { mapVehicle, mapStation, mapRecommendation, mapFleetAnalytics, mapSession } from '@/lib/api';
import type {
  Vehicle, ChargingStation, Recommendation, FleetAnalytics, CostDataPoint, UsageDataPoint, Alert, ExtendedVehicle,
  DiscomDashboardInsights, DiscomPowerGeneration, CPOConsumption, DiscomRevenue, DiscomDemandForecastResponse, CPODemandForecast, DiscomCreditSummary, EnergySource
} from '@/shared/types';

export function useVehicles() {
  return useQuery<Vehicle[]>({
    queryKey: ['/api/v1/vehicles'],
    select: (res: any) => {
      // Backend now returns { data: [...], pagination: {...} }
      const data = res?.data || res || [];
      return data.map(mapVehicle);
    },
  });
}

export function useChargingStations() {
  return useQuery<ChargingStation[]>({
    queryKey: ['/api/v1/charging-stations'],
    select: (res: any) => {
      // Charging stations wasn't strictly using the shared Pagination utility,
      // but if paginated in the future, gracefully handle it:
      const data = res?.data || res || [];
      return data.map(mapStation);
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
    select: (res: any) => {
      const data = res?.data || res || [];
      return data.map(mapRecommendation);
    },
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
      return json?.data || json || [];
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
      return json?.data || json || [];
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
    select: (res: any) => {
      const data = res?.data || res || [];
      return data.map((d: any) => ({
        id: d.id,
        name: d.name,
        email: d.email,
        role: d.role,
        isActive: d.is_active,
      }));
    }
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
    select: (res: any) => {
      const data = res?.data || res || [];
      return data.map(mapSession);
    },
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
      const str = params.toString();
      if (str) url += `?${str}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch costs');
      return res.json();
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
      const str = params.toString();
      if (str) url += `?${str}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch usage');
      return res.json();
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
      return json?.data || json || [];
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

export function useExtendedVehicles() {
  return useQuery<ExtendedVehicle[]>({
    queryKey: ['/api/v1/vehicles/extended'],
    select: (res: any) => res?.data || res || [],
  });
}

export interface DiscomFilters {
  source_id?: string;
  grid_id?: string;
  cpo_id?: string;
  start_date?: string;
  end_date?: string;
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

export function useDiscomDashboard(filters?: DiscomFilters) {
  return useQuery<DiscomDashboardInsights>({
    queryKey: ['/api/v1/discom/dashboard', filters],
    queryFn: async () => {
      const res = await fetch(`/api/v1/discom/dashboard${buildQueryString(filters)}`);
      if (!res.ok) throw new Error('Failed to fetch dashboard');
      return res.json();
    }
  });
}

export function useDiscomPowerGeneration(filters?: DiscomFilters) {
  return useQuery<DiscomPowerGeneration[]>({
    queryKey: ['/api/v1/discom/power-generation', filters],
    queryFn: async () => {
      const res = await fetch(`/api/v1/discom/power-generation${buildQueryString(filters)}`);
      if (!res.ok) throw new Error('Failed to fetch generation');
      return res.json();
    }
  });
}

export function useDiscomConsumption(filters?: DiscomFilters) {
  return useQuery<CPOConsumption[]>({
    queryKey: ['/api/v1/discom/consumption', filters],
    queryFn: async () => {
      const res = await fetch(`/api/v1/discom/consumption${buildQueryString(filters)}`);
      if (!res.ok) throw new Error('Failed to fetch consumption');
      return res.json();
    }
  });
}

export function useDiscomRevenue(filters?: DiscomFilters) {
  return useQuery<DiscomRevenue[]>({
    queryKey: ['/api/v1/discom/revenue', filters],
    queryFn: async () => {
      const res = await fetch(`/api/v1/discom/revenue${buildQueryString(filters)}`);
      if (!res.ok) throw new Error('Failed to fetch revenue');
      return res.json();
    }
  });
}

export function useDiscomDemandForecast() {
  return useQuery<DiscomDemandForecastResponse>({
    queryKey: ['/api/v1/discom/demand-forecast'],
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
      const res = await fetch(`/api/v1/charging-stations/${stationId}/forecast?horizon_days=${horizonDays}`);
      if (!res.ok) throw new Error('Failed to fetch station forecast');
      return res.json();
    },
  });
}

export function useDiscomCredits() {
  return useQuery<DiscomCreditSummary[]>({
    queryKey: ['/api/v1/discom/credits'],
  });
}

export function useEnergySources() {
  return useQuery<EnergySource[]>({
    queryKey: ['/api/v1/energy-sources'],
    queryFn: async () => {
      const res = await fetch('/api/v1/energy-sources');
      if (!res.ok) throw new Error('Failed to fetch energy sources');
      const json = await res.json();
      return json?.data || json || [];
    }
  });
}
