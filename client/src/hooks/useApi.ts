import { useQuery } from '@tanstack/react-query';
import { mapVehicle, mapStation, mapRecommendation, mapFleetAnalytics } from '@/lib/api';
import type { Vehicle, ChargingStation, Recommendation, FleetAnalytics, CostDataPoint, UsageDataPoint, Alert, ExtendedVehicle } from '@/shared/types';

export function useVehicles() {
  return useQuery<Vehicle[]>({
    queryKey: ['/api/v1/vehicles'],
    select: (data: any) => (data || []).map(mapVehicle),
  });
}

export function useChargingStations() {
  return useQuery<ChargingStation[]>({
    queryKey: ['/api/v1/charging-stations'],
    select: (data: any) => (data || []).map(mapStation),
  });
}

export function useRecommendations() {
  return useQuery<Recommendation[]>({
    queryKey: ['/api/v1/recommendations'],
    select: (data: any) => (data || []).map(mapRecommendation),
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
    queryKey: ['/api/v1/drivers'],
    select: (data: any) =>
      (data || []).map((d: any) => ({
        id: d.id,
        name: d.name,
        email: d.email,
        role: d.role,
        isActive: d.is_active,
      })),
  });
}

export function useSessions() {
  return useQuery<any[]>({
    queryKey: ['/api/v1/sessions'],
    select: (data: any) =>
      (data || []).map((s: any) => {
        const converted: any = {};
        for (const key in s) {
          if (s.hasOwnProperty(key)) {
            const camelKey = key.replace(/_([a-z])/g, (_: string, letter: string) => letter.toUpperCase());
            converted[camelKey] = s[key];
          }
        }
        return converted;
      }),
  });
}

export function useCosts() {
  return useQuery<CostDataPoint[]>({
    queryKey: ['/api/v1/analytics/costs'],
  });
}

export function useUsage() {
  return useQuery<UsageDataPoint[]>({
    queryKey: ['/api/v1/analytics/usage'],
  });
}

export function useAlerts() {
  return useQuery<Alert[]>({
    queryKey: ['/api/v1/alerts'],
  });
}

export function useExtendedVehicles() {
  return useQuery<ExtendedVehicle[]>({
    queryKey: ['/api/v1/vehicles/extended'],
  });
}

