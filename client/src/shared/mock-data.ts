import type { Vehicle, ChargingStation, Recommendation, FleetAnalytics, CostDataPoint, UsageDataPoint, Alert } from './types';

export const mockVehicles: Vehicle[] = [
  { id: 'VH001', fleetId: 'FLEET001', vehicleIdentifier: 'KA01AB1234', batteryCapacityKwh: 30.2, efficiencyKmPerKwh: 6.59, currentSoc: 15, status: 'active', isAvailable: true, latitude: 12.9716, longitude: 77.5946, lastLocationUpdate: new Date().toISOString(), createdAt: '2024-01-01', updatedAt: new Date().toISOString() },
  { id: 'VH002', fleetId: 'FLEET001', vehicleIdentifier: 'KA01AB5678', batteryCapacityKwh: 30.2, efficiencyKmPerKwh: 6.59, currentSoc: 85, status: 'charging', isAvailable: true, latitude: 12.9352, longitude: 77.6245, lastLocationUpdate: new Date().toISOString(), createdAt: '2024-01-01', updatedAt: new Date().toISOString() },
  { id: 'VH003', fleetId: 'FLEET001', vehicleIdentifier: 'KA01AB9999', batteryCapacityKwh: 30.2, efficiencyKmPerKwh: 6.59, currentSoc: 45, status: 'active', isAvailable: true, latitude: 12.9141, longitude: 77.6411, lastLocationUpdate: new Date().toISOString(), createdAt: '2024-01-01', updatedAt: new Date().toISOString() },
  { id: 'VH004', fleetId: 'FLEET001', vehicleIdentifier: 'KA01CD2233', batteryCapacityKwh: 40.0, efficiencyKmPerKwh: 7.12, currentSoc: 72, status: 'idle', isAvailable: true, latitude: 12.9600, longitude: 77.5800, lastLocationUpdate: new Date().toISOString(), createdAt: '2024-02-15', updatedAt: new Date().toISOString() },
  { id: 'VH005', fleetId: 'FLEET001', vehicleIdentifier: 'KA01EF4455', batteryCapacityKwh: 30.2, efficiencyKmPerKwh: 6.59, currentSoc: 8, status: 'active', isAvailable: true, latitude: 12.9500, longitude: 77.6100, lastLocationUpdate: new Date().toISOString(), createdAt: '2024-03-01', updatedAt: new Date().toISOString() },
  { id: 'VH006', fleetId: 'FLEET001', vehicleIdentifier: 'KA01GH6677', batteryCapacityKwh: 40.0, efficiencyKmPerKwh: 7.12, currentSoc: 62, status: 'maintenance', isAvailable: false, latitude: 12.9800, longitude: 77.5700, lastLocationUpdate: new Date().toISOString(), createdAt: '2024-01-20', updatedAt: new Date().toISOString() },
];

export const mockStations: ChargingStation[] = [
  { id: 'STN001', name: 'Statiq Koramangala Hub', cpoId: 'CPO001', cpoName: 'Statiq', city: 'Bangalore', latitude: 12.9352, longitude: 77.6191, availableChargers: 3, totalChargers: 5, pricePerKwh: 12, gridWindow: 'peak', createdAt: '2024-01-01' },
  { id: 'STN002', name: 'Tata Power HSR Layout', cpoId: 'CPO002', cpoName: 'Tata Power', city: 'Bangalore', latitude: 12.9121, longitude: 77.6446, availableChargers: 2, totalChargers: 4, pricePerKwh: 8, gridWindow: 'off-peak', createdAt: '2024-01-01' },
  { id: 'STN003', name: 'Ather Grid Indiranagar', cpoId: 'CPO003', cpoName: 'Ather Energy', city: 'Bangalore', latitude: 12.9784, longitude: 77.6408, availableChargers: 4, totalChargers: 6, pricePerKwh: 10, gridWindow: 'off-peak', createdAt: '2024-02-01' },
  { id: 'STN004', name: 'ChargeZone Whitefield', cpoId: 'CPO004', cpoName: 'ChargeZone', city: 'Bangalore', latitude: 12.9698, longitude: 77.7500, availableChargers: 1, totalChargers: 3, pricePerKwh: 14, gridWindow: 'peak', createdAt: '2024-03-01' },
];

export const mockRecommendations: Recommendation[] = [
  { id: 'REC001', vehicleId: 'VH001', stationId: 'STN001', stationName: 'Statiq Koramangala Hub', type: 'CHARGE_NOW', reasonSummary: 'Charge now at peak pricing', predictedCost: 450, predictedWaitTime: 0, status: 'WAITING', createdAt: new Date().toISOString() },
  { id: 'REC002', vehicleId: 'VH001', stationId: 'STN002', stationName: 'Tata Power HSR Layout', type: 'CHARGE_LATER', reasonSummary: 'Wait 2 hours for off-peak pricing and save Rs.170', predictedCost: 280, predictedWaitTime: 120, status: 'WAITING', createdAt: new Date().toISOString() },
  { id: 'REC003', vehicleId: 'VH005', stationId: 'STN003', stationName: 'Ather Grid Indiranagar', type: 'CHARGE_NOW', reasonSummary: 'Critical battery - charge immediately at nearest station', predictedCost: 320, predictedWaitTime: 5, status: 'WAITING', createdAt: new Date().toISOString() },
];

export const mockAnalytics: FleetAnalytics = {
  fleetId: 'FLEET001',
  totalVehicles: 248,
  activeVehicles: 186,
  chargingVehicles: 18,
  lowBatteryVehicles: 3,
  averageSoc: 54,
  todayChargingCost: 12450,
  monthlyChargingCost: 285000,
  costSavingsVsPeak: 42000,
};

export const mockCostData: CostDataPoint[] = [
  { date: 'Mon', actual: 1800, predicted: 2200, savings: 400 },
  { date: 'Tue', actual: 2100, predicted: 2600, savings: 500 },
  { date: 'Wed', actual: 1650, predicted: 2100, savings: 450 },
  { date: 'Thu', actual: 1900, predicted: 2400, savings: 500 },
  { date: 'Fri', actual: 2300, predicted: 2800, savings: 500 },
  { date: 'Sat', actual: 1200, predicted: 1500, savings: 300 },
  { date: 'Sun', actual: 980, predicted: 1200, savings: 220 },
];

export const mockUsageData: UsageDataPoint[] = [
  { hour: '6AM', kwh: 45, vehicles: 3 },
  { hour: '8AM', kwh: 120, vehicles: 8 },
  { hour: '10AM', kwh: 85, vehicles: 5 },
  { hour: '12PM', kwh: 65, vehicles: 4 },
  { hour: '2PM', kwh: 95, vehicles: 6 },
  { hour: '4PM', kwh: 140, vehicles: 9 },
  { hour: '6PM', kwh: 180, vehicles: 12 },
  { hour: '8PM', kwh: 110, vehicles: 7 },
  { hour: '10PM', kwh: 55, vehicles: 3 },
];

export const mockAlerts: Alert[] = [
  { id: 'ALT001', type: 'critical', title: 'Critical Battery Level', message: 'Vehicle KA01AB1234 battery at 15% - immediate charging recommended', vehicleId: 'VH001', timestamp: new Date().toISOString(), isRead: false },
  { id: 'ALT002', type: 'critical', title: 'Critical Battery Level', message: 'Vehicle KA01EF4455 battery at 8% - immediate charging required', vehicleId: 'VH005', timestamp: new Date().toISOString(), isRead: false },
  { id: 'ALT003', type: 'warning', title: 'Peak Pricing Alert', message: 'Grid pricing entering peak window - consider delaying non-urgent charging', timestamp: new Date(Date.now() - 1800000).toISOString(), isRead: false },
  { id: 'ALT004', type: 'info', title: 'Cost Optimization', message: 'Off-peak window starting in 2 hours - 3 vehicles queued for optimal charging', timestamp: new Date(Date.now() - 3600000).toISOString(), isRead: true },
];
