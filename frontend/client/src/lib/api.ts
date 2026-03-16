import type { Vehicle, ChargingStation, Recommendation, FleetAnalytics } from '@/shared/types';

/**
 * Recursively converts snake_case keys to camelCase
 */
function snakeToCamel(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) return obj.map(snakeToCamel);
  if (typeof obj !== 'object') return obj;

  const result: any = {};
  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
      result[camelKey] = snakeToCamel(obj[key]);
    }
  }
  return result;
}

/**
 * Better deterministic hash using FNV-1a for vehicle IDs
 */
function fnvHash(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = (hash * 16777619) >>> 0;
  }
  return hash;
}

/**
 * Generates a deterministic latitude for a vehicle based on its ID
 * Returns a value in Bangalore area range: 12.91-12.99
 */
function generateDeterministicLatitude(vehicleId: string): number {
  const hash = fnvHash(vehicleId);
  return 12.91 + ((hash % 800) / 10000);
}

/**
 * Generates a deterministic longitude for a vehicle based on its ID
 * Returns a value in Bangalore area range: 77.55-77.65
 */
function generateDeterministicLongitude(vehicleId: string): number {
  const hash = fnvHash(vehicleId + '_lon');
  return 77.55 + ((hash % 1000) / 10000);
}

/**
 * Generates a deterministic zone string from a vehicle ID
 * Format: "Zone A-12"
 */
function generateDeterministicZone(vehicleId: string): string {
  const hash = vehicleId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const zoneLetterIndex = hash % 6;
  const zoneLetter = String.fromCharCode(65 + zoneLetterIndex); // A-F
  const zoneNumber = (hash % 25) + 1;
  return `Zone ${zoneLetter}-${zoneNumber}`;
}

/**
 * Generates a random timestamp some hours ago
 */
function generateRandomHoursAgo(): string {
  const hoursAgo = Math.floor(Math.random() * 48) + 1; // 1-48 hours ago
  return new Date(Date.now() - hoursAgo * 3600000).toISOString();
}

/**
 * Maps API vehicle response to frontend Vehicle type
 */
export function mapVehicle(apiData: any): Vehicle {
  const converted = snakeToCamel(apiData);

  return {
    id: String(converted.id),
    fleetId: converted.fleetId,
    vehicleIdentifier: converted.vehicleIdentifier || converted.licensePlate || String(converted.id),
    licensePlate: converted.licensePlate || "",
    make: converted.make || "",
    model: converted.model || "",
    batteryCapacityKwh: converted.batteryCapacityKwh,
    efficiencyKmPerKwh: converted.efficiencyKmPerKwh,
    currentSoc: converted.currentSoc,
    status: converted.status,
    isAvailable: converted.isAvailable,
    latitude: converted.latitude || generateDeterministicLatitude(converted.id),
    longitude: converted.longitude || generateDeterministicLongitude(converted.id),
    city: converted.city || "",
    zone: converted.zone || generateDeterministicZone(converted.id),
    lastLocationUpdate: converted.lastLocationUpdate || generateRandomHoursAgo(),
    createdAt: converted.createdAt,
    updatedAt: converted.updatedAt,
    driver: converted.driver,
  };
}

/**
 * Maps CPO operator_id to human-readable cpoName
 */
function mapOperatorIdToName(operatorId: string): string {
  const mapping: Record<string, string> = {
    STATIQ: 'Statiq',
    TATA_POWER: 'Tata Power',
    ATHER: 'Ather Energy',
    CHARGEZONE: 'ChargeZone',
  };
  return mapping[operatorId] || operatorId;
}

/**
 * Maps API charging station response to frontend ChargingStation type
 */
export function mapStation(apiData: any): ChargingStation {
  const converted = snakeToCamel(apiData);

  return {
    id: String(converted.id),
    name: converted.name,
    cpoId: converted.operatorId,
    cpoName: mapOperatorIdToName(converted.operatorId),
    city: converted.city,
    latitude: converted.latitude,
    longitude: converted.longitude,
    availableChargers: converted.availableChargers,
    totalChargers: converted.totalChargers,
    pricePerKwh: converted.pricePerKwh,
    gridWindow: converted.gridWindow,
    createdAt: converted.createdAt,
  };
}

/**
 * Maps API recommendation response to frontend Recommendation type
 */
export function mapRecommendation(apiData: any): Recommendation {
  const converted = snakeToCamel(apiData);

  // Convert "CHARGE NOW" to "CHARGE_NOW"
  const type = (converted.type || '').replace(/ /g, '_') as 'CHARGE_NOW' | 'CHARGE_LATER';

  return {
    id: converted.id,
    vehicleId: converted.vehicleId,
    stationId: converted.stationId || String(converted.evseId),
    stationName: converted.stationName || `Station ${converted.evseId}`,
    type: type,
    reasonSummary: converted.reasonSummary,
    predictedCost: converted.predictedCost,
    predictedWaitTime: converted.predictedWaitTime,
    status: converted.status,
    createdAt: converted.createdAt,
  };
}

/**
 * Maps API fleet analytics response to frontend FleetAnalytics type
 */
export function mapFleetAnalytics(apiData: any): FleetAnalytics {
  const converted = snakeToCamel(apiData);

  return {
    fleetId: converted.fleetId,
    totalVehicles: converted.totalVehicles,
    activeVehicles: converted.activeVehicles,
    chargingVehicles: converted.chargingVehicles,
    lowBatteryVehicles: converted.lowBatteryVehicles,
    averageSoc: converted.averageSoc,
    todayChargingCost: converted.todayChargingCost,
    monthlyChargingCost: converted.monthlyChargingCost,
    costSavingsVsPeak: converted.costSavingsVsPeak,
    totalEnergyKwh: converted.totalEnergyKwh || 0,
    gridLoadFactor: converted.gridLoadFactor || 0,
  };
}

/**
 * Maps API session response to frontend ChargingSession type (with extra fields for demo)
 */
export function mapSession(apiData: any): any {
  const converted = snakeToCamel(apiData);

  const vehicleIdentifier =
    converted.vehicle?.vehicleIdentifier ||
    converted.vehicle?.licensePlate ||
    converted.licensePlate ||
    String(converted.vehicleId ?? converted.id ?? "");

  return {
    id: converted.id,
    vehicleId: converted.vehicleId,
    vehicleIdentifier,
    licensePlate: converted.vehicle?.licensePlate || converted.licensePlate || "",
    stationName: converted.stationName || "Station",
    startTime: converted.startTime,
    endTime: converted.endTime,
    currentSoc: converted.currentSoc || converted.vehicle?.currentSoc || 0,
    startSoc: converted.startSoc || 0,
    chargingRateKw: converted.chargingRateKw || 0,
    estimatedCompletion: converted.estimatedCompletion || "—",
    status: converted.status || "active",
    cost: converted.totalCost || 0,
    kwh: converted.kwh || 0,
    city: converted.vehicle?.city || "",
  };
}

/**
 * Maps API compliance log response to frontend DriverComplianceLog type
 */
export function mapComplianceLog(apiData: any): any {
  return snakeToCamel(apiData);
}
