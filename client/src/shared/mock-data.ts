import type { Vehicle, ChargingStation, Recommendation, FleetAnalytics, CostDataPoint, UsageDataPoint, Alert } from './types';

export const mockVehicles: Vehicle[] = [
  { id: 'VH001', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-B159', batteryCapacityKwh: 30.2, efficiencyKmPerKwh: 6.59, currentSoc: 12, status: 'active', isAvailable: true, latitude: 12.9716, longitude: 77.5946, zone: 'Zone A-12', lastLocationUpdate: new Date(Date.now() - 7200000).toISOString(), createdAt: '2024-01-01', updatedAt: new Date().toISOString() },
  { id: 'VH002', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-D523', batteryCapacityKwh: 30.2, efficiencyKmPerKwh: 6.59, currentSoc: 15, status: 'active', isAvailable: true, latitude: 12.9352, longitude: 77.6245, zone: 'Zone B-04', lastLocationUpdate: new Date(Date.now() - 5400000).toISOString(), createdAt: '2024-01-01', updatedAt: new Date().toISOString() },
  { id: 'VH003', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-C992', batteryCapacityKwh: 30.2, efficiencyKmPerKwh: 6.59, currentSoc: 18, status: 'active', isAvailable: true, latitude: 12.9141, longitude: 77.6411, zone: 'Zone C-18', lastLocationUpdate: new Date(Date.now() - 1800000).toISOString(), createdAt: '2024-01-01', updatedAt: new Date().toISOString() },
  { id: 'VH004', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-F789', batteryCapacityKwh: 30.2, efficiencyKmPerKwh: 6.59, currentSoc: 32, status: 'active', isAvailable: true, latitude: 12.9520, longitude: 77.6100, zone: 'Zone D-05', lastLocationUpdate: new Date(Date.now() - 10800000).toISOString(), createdAt: '2024-01-01', updatedAt: new Date().toISOString() },
  { id: 'VH005', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-G456', batteryCapacityKwh: 30.2, efficiencyKmPerKwh: 6.59, currentSoc: 45, status: 'active', isAvailable: true, latitude: 12.9800, longitude: 77.5700, zone: 'Zone F-11', lastLocationUpdate: new Date(Date.now() - 9000000).toISOString(), createdAt: '2024-01-01', updatedAt: new Date().toISOString() },
  { id: 'VH006', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-H234', batteryCapacityKwh: 40.0, efficiencyKmPerKwh: 7.12, currentSoc: 38, status: 'active', isAvailable: true, latitude: 12.9600, longitude: 77.6350, zone: 'Zone A-08', lastLocationUpdate: new Date(Date.now() - 14400000).toISOString(), createdAt: '2024-02-01', updatedAt: new Date().toISOString() },
  { id: 'VH007', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-J567', batteryCapacityKwh: 30.2, efficiencyKmPerKwh: 6.59, currentSoc: 42, status: 'active', isAvailable: true, latitude: 12.9450, longitude: 77.5850, zone: 'Zone E-15', lastLocationUpdate: new Date(Date.now() - 3600000).toISOString(), createdAt: '2024-01-15', updatedAt: new Date().toISOString() },
  { id: 'VH008', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-K890', batteryCapacityKwh: 40.0, efficiencyKmPerKwh: 7.12, currentSoc: 48, status: 'active', isAvailable: true, latitude: 12.9250, longitude: 77.6500, zone: 'Zone B-22', lastLocationUpdate: new Date(Date.now() - 7200000).toISOString(), createdAt: '2024-02-15', updatedAt: new Date().toISOString() },
  { id: 'VH009', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-A112', batteryCapacityKwh: 30.2, efficiencyKmPerKwh: 6.59, currentSoc: 85, status: 'charging', isAvailable: true, latitude: 12.9352, longitude: 77.6191, zone: 'Zone A-12', lastLocationUpdate: new Date().toISOString(), createdAt: '2024-01-01', updatedAt: new Date().toISOString() },
  { id: 'VH010', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-B334', batteryCapacityKwh: 40.0, efficiencyKmPerKwh: 7.12, currentSoc: 62, status: 'charging', isAvailable: true, latitude: 12.9121, longitude: 77.6446, zone: 'Zone C-07', lastLocationUpdate: new Date().toISOString(), createdAt: '2024-01-20', updatedAt: new Date().toISOString() },
  { id: 'VH011', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-C556', batteryCapacityKwh: 30.2, efficiencyKmPerKwh: 6.59, currentSoc: 45, status: 'charging', isAvailable: true, latitude: 12.9784, longitude: 77.6408, zone: 'Zone D-14', lastLocationUpdate: new Date().toISOString(), createdAt: '2024-03-01', updatedAt: new Date().toISOString() },
  { id: 'VH012', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-D778', batteryCapacityKwh: 30.2, efficiencyKmPerKwh: 6.59, currentSoc: 78, status: 'active', isAvailable: true, latitude: 12.9650, longitude: 77.5950, zone: 'Zone A-03', lastLocationUpdate: new Date(Date.now() - 900000).toISOString(), createdAt: '2024-01-01', updatedAt: new Date().toISOString() },
  { id: 'VH013', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-E991', batteryCapacityKwh: 40.0, efficiencyKmPerKwh: 7.12, currentSoc: 92, status: 'active', isAvailable: true, latitude: 12.9400, longitude: 77.6200, zone: 'Zone B-16', lastLocationUpdate: new Date(Date.now() - 1200000).toISOString(), createdAt: '2024-02-01', updatedAt: new Date().toISOString() },
  { id: 'VH014', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-F223', batteryCapacityKwh: 30.2, efficiencyKmPerKwh: 6.59, currentSoc: 67, status: 'active', isAvailable: true, latitude: 12.9550, longitude: 77.6300, zone: 'Zone C-09', lastLocationUpdate: new Date(Date.now() - 2400000).toISOString(), createdAt: '2024-01-10', updatedAt: new Date().toISOString() },
  { id: 'VH015', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-G445', batteryCapacityKwh: 40.0, efficiencyKmPerKwh: 7.12, currentSoc: 88, status: 'active', isAvailable: true, latitude: 12.9700, longitude: 77.6050, zone: 'Zone D-02', lastLocationUpdate: new Date(Date.now() - 600000).toISOString(), createdAt: '2024-03-15', updatedAt: new Date().toISOString() },
  { id: 'VH016', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-H667', batteryCapacityKwh: 30.2, efficiencyKmPerKwh: 6.59, currentSoc: 55, status: 'active', isAvailable: true, latitude: 12.9300, longitude: 77.6150, zone: 'Zone E-20', lastLocationUpdate: new Date(Date.now() - 4800000).toISOString(), createdAt: '2024-02-20', updatedAt: new Date().toISOString() },
  { id: 'VH017', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-J889', batteryCapacityKwh: 40.0, efficiencyKmPerKwh: 7.12, currentSoc: 73, status: 'active', isAvailable: true, latitude: 12.9850, longitude: 77.5800, zone: 'Zone F-06', lastLocationUpdate: new Date(Date.now() - 3000000).toISOString(), createdAt: '2024-01-25', updatedAt: new Date().toISOString() },
  { id: 'VH018', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-K112', batteryCapacityKwh: 30.2, efficiencyKmPerKwh: 6.59, currentSoc: 60, status: 'idle', isAvailable: true, latitude: 12.9500, longitude: 77.5900, zone: 'Zone A-17', lastLocationUpdate: new Date(Date.now() - 21600000).toISOString(), createdAt: '2024-01-01', updatedAt: new Date().toISOString() },
  { id: 'VH019', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-L334', batteryCapacityKwh: 40.0, efficiencyKmPerKwh: 7.12, currentSoc: 82, status: 'idle', isAvailable: true, latitude: 12.9200, longitude: 77.6350, zone: 'Zone B-10', lastLocationUpdate: new Date(Date.now() - 28800000).toISOString(), createdAt: '2024-02-10', updatedAt: new Date().toISOString() },
  { id: 'VH020', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-M556', batteryCapacityKwh: 30.2, efficiencyKmPerKwh: 6.59, currentSoc: 70, status: 'idle', isAvailable: true, latitude: 12.9750, longitude: 77.6450, zone: 'Zone C-24', lastLocationUpdate: new Date(Date.now() - 43200000).toISOString(), createdAt: '2024-03-05', updatedAt: new Date().toISOString() },
  { id: 'VH021', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-N778', batteryCapacityKwh: 40.0, efficiencyKmPerKwh: 7.12, currentSoc: 95, status: 'idle', isAvailable: true, latitude: 12.9150, longitude: 77.5750, zone: 'Zone D-19', lastLocationUpdate: new Date(Date.now() - 36000000).toISOString(), createdAt: '2024-01-05', updatedAt: new Date().toISOString() },
  { id: 'VH022', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-P991', batteryCapacityKwh: 30.2, efficiencyKmPerKwh: 6.59, currentSoc: 50, status: 'maintenance', isAvailable: false, latitude: 12.9600, longitude: 77.5800, zone: 'Zone A-01', lastLocationUpdate: new Date(Date.now() - 86400000).toISOString(), createdAt: '2024-01-01', updatedAt: new Date().toISOString() },
  { id: 'VH023', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-Q223', batteryCapacityKwh: 40.0, efficiencyKmPerKwh: 7.12, currentSoc: 35, status: 'maintenance', isAvailable: false, latitude: 12.9400, longitude: 77.6000, zone: 'Zone E-13', lastLocationUpdate: new Date(Date.now() - 172800000).toISOString(), createdAt: '2024-02-25', updatedAt: new Date().toISOString() },
  { id: 'VH024', fleetId: 'FLEET001', vehicleIdentifier: 'VEH-R445', batteryCapacityKwh: 30.2, efficiencyKmPerKwh: 6.59, currentSoc: 40, status: 'maintenance', isAvailable: false, latitude: 12.9350, longitude: 77.6100, zone: 'Zone F-08', lastLocationUpdate: new Date(Date.now() - 259200000).toISOString(), createdAt: '2024-03-10', updatedAt: new Date().toISOString() },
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
  { id: 'REC003', vehicleId: 'VH002', stationId: 'STN003', stationName: 'Ather Grid Indiranagar', type: 'CHARGE_NOW', reasonSummary: 'Critical battery - charge immediately at nearest station', predictedCost: 320, predictedWaitTime: 5, status: 'WAITING', createdAt: new Date().toISOString() },
];

export const mockAnalytics: FleetAnalytics = {
  fleetId: 'FLEET001',
  totalVehicles: 24,
  activeVehicles: 14,
  chargingVehicles: 3,
  lowBatteryVehicles: 3,
  averageSoc: 56,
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

export type ExtendedVehicle = {
  id: string;
  type: 'standard' | 'long-range' | 'compact';
  battery: {
    percentage: number;
    status: 'critical' | 'low' | 'healthy';
    lastCharged: string;
  };
  range: {
    estimated: number;
    unit: 'km' | 'mi';
  };
  location: {
    zone: string;
    coordinates: {
      lat: number;
      lng: number;
    };
  };
  driver?: {
    name: string;
  };
  status: 'in-service' | 'maintenance' | 'offline';
  lastUpdate: string;
};

export const mockVehiclesExtended: ExtendedVehicle[] = [
  { id: 'VEH-B159', type: 'standard', battery: { percentage: 12, status: 'critical', lastCharged: '2h ago' }, range: { estimated: 24, unit: 'km' }, location: { zone: 'Zone A-12', coordinates: { lat: 12.9716, lng: 77.5946 } }, driver: { name: 'Amit K.' }, status: 'in-service', lastUpdate: '2h ago' },
  { id: 'VEH-D523', type: 'compact', battery: { percentage: 15, status: 'critical', lastCharged: '4h ago' }, range: { estimated: 19, unit: 'km' }, location: { zone: 'Zone B-04', coordinates: { lat: 12.9352, lng: 77.6245 } }, driver: { name: 'Rahul S.' }, status: 'in-service', lastUpdate: '1h ago' },
  { id: 'VEH-C992', type: 'standard', battery: { percentage: 18, status: 'critical', lastCharged: '3h ago' }, range: { estimated: 29, unit: 'km' }, location: { zone: 'Zone C-18', coordinates: { lat: 12.9141, lng: 77.6411 } }, driver: { name: 'Priya M.' }, status: 'in-service', lastUpdate: '45m ago' },
  { id: 'VEH-F789', type: 'long-range', battery: { percentage: 32, status: 'low', lastCharged: '2.5h ago' }, range: { estimated: 64, unit: 'km' }, location: { zone: 'Zone D-05', coordinates: { lat: 12.9520, lng: 77.6100 } }, driver: { name: 'Sita R.' }, status: 'in-service', lastUpdate: '3h ago' },
  { id: 'VEH-E334', type: 'standard', battery: { percentage: 38, status: 'low', lastCharged: '1h ago' }, range: { estimated: 62, unit: 'km' }, location: { zone: 'Zone E-22', coordinates: { lat: 12.9600, lng: 77.6350 } }, status: 'in-service', lastUpdate: '1h ago' },
  { id: 'VEH-A821', type: 'compact', battery: { percentage: 28, status: 'low', lastCharged: '5h ago' }, range: { estimated: 35, unit: 'km' }, location: { zone: 'Zone A-08', coordinates: { lat: 12.9450, lng: 77.5850 } }, driver: { name: 'Manoj J.' }, status: 'in-service', lastUpdate: '4h ago' },
  { id: 'VEH-H234', type: 'standard', battery: { percentage: 35, status: 'low', lastCharged: '3h ago' }, range: { estimated: 57, unit: 'km' }, location: { zone: 'Zone F-11', coordinates: { lat: 12.9800, lng: 77.5700 } }, status: 'in-service', lastUpdate: '2h ago' },
  { id: 'VEH-K567', type: 'long-range', battery: { percentage: 40, status: 'low', lastCharged: '1.5h ago' }, range: { estimated: 82, unit: 'km' }, location: { zone: 'Zone B-15', coordinates: { lat: 12.9250, lng: 77.6500 } }, driver: { name: 'Neha S.' }, status: 'in-service', lastUpdate: '1h ago' },
  { id: 'VEH-G456', type: 'long-range', battery: { percentage: 82, status: 'healthy', lastCharged: '45m ago' }, range: { estimated: 168, unit: 'km' }, location: { zone: 'Zone G-09', coordinates: { lat: 12.9650, lng: 77.5950 } }, driver: { name: 'Raj P.' }, status: 'in-service', lastUpdate: '45m ago' },
  { id: 'VEH-H123', type: 'standard', battery: { percentage: 91, status: 'healthy', lastCharged: '20m ago' }, range: { estimated: 149, unit: 'km' }, location: { zone: 'Zone H-15', coordinates: { lat: 12.9400, lng: 77.6200 } }, driver: { name: 'Neha S.' }, status: 'in-service', lastUpdate: '20m ago' },
  { id: 'VEH-J567', type: 'compact', battery: { percentage: 65, status: 'healthy', lastCharged: '1h ago' }, range: { estimated: 81, unit: 'km' }, location: { zone: 'Zone E-15', coordinates: { lat: 12.9550, lng: 77.6300 } }, status: 'in-service', lastUpdate: '1h ago' },
  { id: 'VEH-K890', type: 'long-range', battery: { percentage: 78, status: 'healthy', lastCharged: '2h ago' }, range: { estimated: 160, unit: 'km' }, location: { zone: 'Zone B-22', coordinates: { lat: 12.9700, lng: 77.6050 } }, status: 'in-service', lastUpdate: '2h ago' },
  { id: 'VEH-L234', type: 'standard', battery: { percentage: 56, status: 'healthy', lastCharged: '3h ago' }, range: { estimated: 92, unit: 'km' }, location: { zone: 'Zone C-07', coordinates: { lat: 12.9300, lng: 77.6150 } }, driver: { name: 'Vikram T.' }, status: 'in-service', lastUpdate: '1.5h ago' },
  { id: 'VEH-M678', type: 'compact', battery: { percentage: 72, status: 'healthy', lastCharged: '1.5h ago' }, range: { estimated: 90, unit: 'km' }, location: { zone: 'Zone D-19', coordinates: { lat: 12.9850, lng: 77.5800 } }, status: 'in-service', lastUpdate: '45m ago' },
  { id: 'VEH-N901', type: 'long-range', battery: { percentage: 88, status: 'healthy', lastCharged: '30m ago' }, range: { estimated: 180, unit: 'km' }, location: { zone: 'Zone F-03', coordinates: { lat: 12.9500, lng: 77.5900 } }, driver: { name: 'Arjun M.' }, status: 'in-service', lastUpdate: '30m ago' },
  { id: 'VEH-P345', type: 'standard', battery: { percentage: 62, status: 'healthy', lastCharged: '2h ago' }, range: { estimated: 101, unit: 'km' }, location: { zone: 'Zone A-25', coordinates: { lat: 12.9200, lng: 77.6350 } }, status: 'in-service', lastUpdate: '1h ago' },
  { id: 'VEH-Q789', type: 'compact', battery: { percentage: 48, status: 'healthy', lastCharged: '4h ago' }, range: { estimated: 60, unit: 'km' }, location: { zone: 'Zone G-14', coordinates: { lat: 12.9750, lng: 77.6450 } }, driver: { name: 'Divya K.' }, status: 'in-service', lastUpdate: '2h ago' },
  { id: 'VEH-R123', type: 'long-range', battery: { percentage: 95, status: 'healthy', lastCharged: '15m ago' }, range: { estimated: 194, unit: 'km' }, location: { zone: 'Zone H-08', coordinates: { lat: 12.9150, lng: 77.5750 } }, status: 'in-service', lastUpdate: '15m ago' },
  { id: 'VEH-S456', type: 'standard', battery: { percentage: 74, status: 'healthy', lastCharged: '1h ago' }, range: { estimated: 121, unit: 'km' }, location: { zone: 'Zone C-21', coordinates: { lat: 12.9400, lng: 77.6000 } }, driver: { name: 'Suresh R.' }, status: 'in-service', lastUpdate: '45m ago' },
  { id: 'VEH-T890', type: 'compact', battery: { percentage: 58, status: 'healthy', lastCharged: '2.5h ago' }, range: { estimated: 72, unit: 'km' }, location: { zone: 'Zone E-10', coordinates: { lat: 12.9600, lng: 77.5800 } }, status: 'in-service', lastUpdate: '1.5h ago' },
  { id: 'VEH-U234', type: 'long-range', battery: { percentage: 86, status: 'healthy', lastCharged: '1h ago' }, range: { estimated: 176, unit: 'km' }, location: { zone: 'Zone F-18', coordinates: { lat: 12.9350, lng: 77.6100 } }, driver: { name: 'Kavita P.' }, status: 'in-service', lastUpdate: '30m ago' },
  { id: 'VEH-V678', type: 'standard', battery: { percentage: 69, status: 'healthy', lastCharged: '2h ago' }, range: { estimated: 113, unit: 'km' }, location: { zone: 'Zone B-06', coordinates: { lat: 12.9700, lng: 77.6300 } }, status: 'in-service', lastUpdate: '1h ago' },
  { id: 'VEH-W901', type: 'compact', battery: { percentage: 52, status: 'healthy', lastCharged: '3h ago' }, range: { estimated: 65, unit: 'km' }, location: { zone: 'Zone D-12', coordinates: { lat: 12.9550, lng: 77.6200 } }, driver: { name: 'Anand L.' }, status: 'in-service', lastUpdate: '2h ago' },
  { id: 'VEH-X345', type: 'long-range', battery: { percentage: 77, status: 'healthy', lastCharged: '1.5h ago' }, range: { estimated: 158, unit: 'km' }, location: { zone: 'Zone A-17', coordinates: { lat: 12.9800, lng: 77.5900 } }, status: 'in-service', lastUpdate: '1h ago' },
];

export function filterVehiclesExtended(
  vehicles: ExtendedVehicle[],
  filter: 'all' | 'critical' | 'low' | 'healthy',
  searchQuery: string = ''
): ExtendedVehicle[] {
  let filtered = vehicles;

  if (filter !== 'all') {
    filtered = filtered.filter(v => v.battery.status === filter);
  }

  if (searchQuery.trim()) {
    const query = searchQuery.toLowerCase();
    filtered = filtered.filter(v =>
      v.id.toLowerCase().includes(query) ||
      v.location.zone.toLowerCase().includes(query) ||
      v.driver?.name.toLowerCase().includes(query)
    );
  }

  return filtered;
}

export function getExtendedFilterCounts(vehicles: ExtendedVehicle[]) {
  return {
    all: vehicles.length,
    critical: vehicles.filter(v => v.battery.status === 'critical').length,
    low: vehicles.filter(v => v.battery.status === 'low').length,
    healthy: vehicles.filter(v => v.battery.status === 'healthy').length,
  };
}

export const mockAlerts: Alert[] = [
  { id: 'ALT001', type: 'critical', title: 'Critical Battery Level', message: 'Vehicle VEH-B159 battery at 12% - immediate charging recommended', vehicleId: 'VH001', timestamp: new Date().toISOString(), isRead: false },
  { id: 'ALT002', type: 'critical', title: 'Critical Battery Level', message: 'Vehicle VEH-D523 battery at 15% - immediate charging required', vehicleId: 'VH002', timestamp: new Date().toISOString(), isRead: false },
  { id: 'ALT003', type: 'warning', title: 'Peak Pricing Alert', message: 'Grid pricing entering peak window - consider delaying non-urgent charging', timestamp: new Date(Date.now() - 1800000).toISOString(), isRead: false },
  { id: 'ALT004', type: 'info', title: 'Cost Optimization', message: 'Off-peak window starting in 2 hours - 3 vehicles queued for optimal charging', timestamp: new Date(Date.now() - 3600000).toISOString(), isRead: true },
];
