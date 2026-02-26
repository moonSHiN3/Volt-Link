export interface ChargingLog {
  id: string;
  vehicleId: string;
  driver: {
    id: string;
    name: string;
  };
  station: string;
  recommendationType?: 'optimal' | 'backup';
  energy: number;
  cost: number;
  potentialLoss?: number;
  status: 'accepted' | 'pending' | 'declined';
  declineReason?: string;
  declinedAt?: string;
  timestamp: string;
}

const stations = [
  'Tata Power HSR Layout', 'ChargeZone Whitefield', 'BESCOM EV Hub Koramangala',
  'Ather Grid Indiranagar', 'BPCL Charging Point MG Road', 'Magenta ChargeGrid Hebbal',
  'Fortum Charge & Drive Bellandur', 'Exicom EV Station Marathahalli',
  'Kazam EV Hub Electronic City', 'CEAT Smart Gig Jayanagar',
];

const drivers = [
  { id: 'DRV-001', name: 'Rajesh Kumar' },
  { id: 'DRV-002', name: 'Priya Singh' },
  { id: 'DRV-003', name: 'Anjali Verma' },
  { id: 'DRV-004', name: 'Suresh Patel' },
  { id: 'DRV-005', name: 'Kavita Sharma' },
  { id: 'DRV-006', name: 'Vikram Shah' },
  { id: 'DRV-007', name: 'Amit Patel' },
  { id: 'DRV-008', name: 'Sneha Reddy' },
  { id: 'DRV-009', name: 'Rahul Nair' },
  { id: 'DRV-010', name: 'Deepika Rao' },
  { id: 'DRV-011', name: 'Arjun Mehta' },
  { id: 'DRV-012', name: 'Neha Joshi' },
];

const declineReasons = [
  'Vehicle scheduled for maintenance at the requested time',
  'Driver was reassigned to urgent delivery route',
  'Station was at full capacity upon arrival',
  'Driver experienced traffic delay, missed booking window',
  'Preferred a closer station due to low battery warning',
  'Emergency reroute for priority cargo',
  'Station connector type mismatch with vehicle',
  'Driver requested same-day off for personal emergency',
  'Fleet manager override — vehicle needed for inspection',
  'Route change made recommended station impractical',
];

export const mockChargingLogs: ChargingLog[] = [
  { id: 'LOG-001', vehicleId: 'VEH-001', driver: drivers[0], station: stations[0], recommendationType: 'optimal', energy: 42.5, cost: 510.0, status: 'accepted', timestamp: '2026-02-26T14:23:00Z' },
  { id: 'LOG-002', vehicleId: 'VEH-007', driver: drivers[6], station: stations[1], recommendationType: 'optimal', energy: 38.2, cost: 458.4, status: 'accepted', timestamp: '2026-02-26T12:10:00Z' },
  { id: 'LOG-003', vehicleId: 'VEH-018', driver: drivers[5], station: stations[2], recommendationType: 'optimal', energy: 55.8, cost: 669.6, status: 'accepted', timestamp: '2026-02-26T09:45:00Z' },
  { id: 'LOG-004', vehicleId: 'VEH-025', driver: drivers[7], station: stations[3], recommendationType: 'optimal', energy: 25.0, cost: 300.0, status: 'accepted', timestamp: '2026-02-26T11:30:00Z' },
  { id: 'LOG-005', vehicleId: 'VEH-011', driver: drivers[10], station: stations[4], recommendationType: 'optimal', energy: 47.3, cost: 567.6, status: 'accepted', timestamp: '2026-02-26T08:15:00Z' },
  { id: 'LOG-006', vehicleId: 'VEH-014', driver: drivers[3], station: stations[5], recommendationType: 'backup', energy: 31.9, cost: 382.8, status: 'accepted', timestamp: '2026-02-25T16:50:00Z' },
  { id: 'LOG-007', vehicleId: 'VEH-003', driver: drivers[2], station: stations[6], recommendationType: 'optimal', energy: 60.0, cost: 720.0, status: 'accepted', timestamp: '2026-02-25T15:30:00Z' },
  { id: 'LOG-008', vehicleId: 'VEH-019', driver: drivers[11], station: stations[7], recommendationType: 'optimal', energy: 22.4, cost: 268.8, status: 'accepted', timestamp: '2026-02-25T13:00:00Z' },
  { id: 'LOG-009', vehicleId: 'VEH-022', driver: drivers[8], station: stations[8], recommendationType: 'backup', energy: 48.7, cost: 584.4, status: 'accepted', timestamp: '2026-02-25T10:45:00Z' },
  { id: 'LOG-010', vehicleId: 'VEH-005', driver: drivers[4], station: stations[9], recommendationType: 'optimal', energy: 35.5, cost: 426.0, status: 'accepted', timestamp: '2026-02-25T09:20:00Z' },
  { id: 'LOG-011', vehicleId: 'VEH-008', driver: drivers[1], station: stations[0], recommendationType: 'optimal', energy: 52.1, cost: 625.2, status: 'accepted', timestamp: '2026-02-24T17:40:00Z' },
  { id: 'LOG-012', vehicleId: 'VEH-016', driver: drivers[9], station: stations[2], recommendationType: 'optimal', energy: 28.8, cost: 345.6, status: 'accepted', timestamp: '2026-02-24T14:15:00Z' },
  { id: 'LOG-013', vehicleId: 'VEH-020', driver: drivers[0], station: stations[4], recommendationType: 'backup', energy: 44.0, cost: 528.0, status: 'accepted', timestamp: '2026-02-24T11:00:00Z' },
  { id: 'LOG-014', vehicleId: 'VEH-002', driver: drivers[5], station: stations[6], recommendationType: 'optimal', energy: 57.3, cost: 687.6, status: 'accepted', timestamp: '2026-02-24T08:30:00Z' },
  { id: 'LOG-015', vehicleId: 'VEH-010', driver: drivers[7], station: stations[1], recommendationType: 'optimal', energy: 33.6, cost: 403.2, status: 'accepted', timestamp: '2026-02-23T18:00:00Z' },
  { id: 'LOG-016', vehicleId: 'VEH-024', driver: drivers[11], station: stations[3], recommendationType: 'optimal', energy: 41.2, cost: 494.4, status: 'accepted', timestamp: '2026-02-23T15:45:00Z' },
  { id: 'LOG-017', vehicleId: 'VEH-006', driver: drivers[3], station: stations[7], recommendationType: 'backup', energy: 26.9, cost: 322.8, status: 'accepted', timestamp: '2026-02-23T12:30:00Z' },
  { id: 'LOG-018', vehicleId: 'VEH-013', driver: drivers[6], station: stations[9], recommendationType: 'optimal', energy: 50.4, cost: 604.8, status: 'accepted', timestamp: '2026-02-23T09:15:00Z' },
  { id: 'LOG-019', vehicleId: 'VEH-021', driver: drivers[10], station: stations[5], recommendationType: 'optimal', energy: 39.7, cost: 476.4, status: 'accepted', timestamp: '2026-02-22T16:20:00Z' },
  { id: 'LOG-020', vehicleId: 'VEH-004', driver: drivers[2], station: stations[8], recommendationType: 'optimal', energy: 29.5, cost: 354.0, status: 'accepted', timestamp: '2026-02-22T13:50:00Z' },
  { id: 'LOG-021', vehicleId: 'VEH-017', driver: drivers[4], station: stations[0], recommendationType: 'backup', energy: 45.8, cost: 549.6, status: 'accepted', timestamp: '2026-02-22T10:10:00Z' },
  { id: 'LOG-022', vehicleId: 'VEH-023', driver: drivers[8], station: stations[2], recommendationType: 'optimal', energy: 53.2, cost: 638.4, status: 'accepted', timestamp: '2026-02-21T17:00:00Z' },
  { id: 'LOG-023', vehicleId: 'VEH-009', driver: drivers[1], station: stations[4], recommendationType: 'optimal', energy: 36.1, cost: 433.2, status: 'accepted', timestamp: '2026-02-21T14:30:00Z' },
  { id: 'LOG-024', vehicleId: 'VEH-012', driver: drivers[9], station: stations[6], recommendationType: 'optimal', energy: 24.7, cost: 296.4, status: 'accepted', timestamp: '2026-02-21T11:15:00Z' },
  { id: 'LOG-025', vehicleId: 'VEH-015', driver: drivers[4], station: stations[1], recommendationType: 'optimal', energy: 0, cost: 0, status: 'pending', timestamp: '2026-02-26T15:00:00Z' },
  { id: 'LOG-026', vehicleId: 'VEH-002', driver: drivers[5], station: stations[3], recommendationType: 'optimal', energy: 0, cost: 0, status: 'pending', timestamp: '2026-02-26T13:30:00Z' },
  { id: 'LOG-027', vehicleId: 'VEH-019', driver: drivers[11], station: stations[7], recommendationType: 'backup', energy: 0, cost: 0, status: 'pending', timestamp: '2026-02-25T17:45:00Z' },
  { id: 'LOG-028', vehicleId: 'VEH-008', driver: drivers[1], station: stations[5], recommendationType: 'optimal', energy: 0, cost: 0, status: 'pending', timestamp: '2026-02-25T14:20:00Z' },
  { id: 'LOG-029', vehicleId: 'VEH-012', driver: drivers[1], station: stations[0], recommendationType: 'optimal', energy: 0, cost: 0, potentialLoss: 153.0, status: 'declined', declineReason: declineReasons[0], declinedAt: '2 hours ago', timestamp: '2026-02-26T13:45:00Z' },
  { id: 'LOG-030', vehicleId: 'VEH-003', driver: drivers[2], station: stations[2], recommendationType: 'optimal', energy: 0, cost: 0, potentialLoss: 110.4, status: 'declined', declineReason: declineReasons[1], declinedAt: '5 hours ago', timestamp: '2026-02-26T10:20:00Z' },
  { id: 'LOG-031', vehicleId: 'VEH-020', driver: drivers[0], station: stations[6], recommendationType: 'optimal', energy: 0, cost: 0, potentialLoss: 87.6, status: 'declined', declineReason: declineReasons[2], declinedAt: 'Yesterday', timestamp: '2026-02-25T16:10:00Z' },
  { id: 'LOG-032', vehicleId: 'VEH-007', driver: drivers[6], station: stations[4], recommendationType: 'backup', energy: 0, cost: 0, potentialLoss: 201.0, status: 'declined', declineReason: declineReasons[3], declinedAt: 'Yesterday', timestamp: '2026-02-25T11:30:00Z' },
  { id: 'LOG-033', vehicleId: 'VEH-016', driver: drivers[9], station: stations[8], recommendationType: 'optimal', energy: 0, cost: 0, potentialLoss: 132.0, status: 'declined', declineReason: declineReasons[4], declinedAt: '2 days ago', timestamp: '2026-02-24T15:00:00Z' },
  { id: 'LOG-034', vehicleId: 'VEH-001', driver: drivers[0], station: stations[3], recommendationType: 'optimal', energy: 0, cost: 0, potentialLoss: 75.6, status: 'declined', declineReason: declineReasons[5], declinedAt: '2 days ago', timestamp: '2026-02-24T09:45:00Z' },
  { id: 'LOG-035', vehicleId: 'VEH-024', driver: drivers[11], station: stations[1], recommendationType: 'optimal', energy: 0, cost: 0, potentialLoss: 168.0, status: 'declined', declineReason: declineReasons[6], declinedAt: '3 days ago', timestamp: '2026-02-23T14:00:00Z' },
  { id: 'LOG-036', vehicleId: 'VEH-011', driver: drivers[10], station: stations[9], recommendationType: 'backup', energy: 0, cost: 0, potentialLoss: 96.0, status: 'declined', declineReason: declineReasons[7], declinedAt: '3 days ago', timestamp: '2026-02-23T10:30:00Z' },
  { id: 'LOG-037', vehicleId: 'VEH-006', driver: drivers[3], station: stations[5], recommendationType: 'optimal', energy: 0, cost: 0, potentialLoss: 117.6, status: 'declined', declineReason: declineReasons[8], declinedAt: '4 days ago', timestamp: '2026-02-22T17:15:00Z' },
  { id: 'LOG-038', vehicleId: 'VEH-018', driver: drivers[5], station: stations[7], recommendationType: 'optimal', energy: 0, cost: 0, potentialLoss: 144.0, status: 'declined', declineReason: declineReasons[9], declinedAt: '4 days ago', timestamp: '2026-02-22T12:00:00Z' },
  { id: 'LOG-039', vehicleId: 'VEH-005', driver: drivers[4], station: stations[2], recommendationType: 'optimal', energy: 49.6, cost: 595.2, status: 'accepted', timestamp: '2026-02-20T16:45:00Z' },
  { id: 'LOG-040', vehicleId: 'VEH-014', driver: drivers[3], station: stations[0], recommendationType: 'backup', energy: 32.8, cost: 393.6, status: 'accepted', timestamp: '2026-02-20T13:20:00Z' },
  { id: 'LOG-041', vehicleId: 'VEH-022', driver: drivers[8], station: stations[4], recommendationType: 'optimal', energy: 58.0, cost: 696.0, status: 'accepted', timestamp: '2026-02-20T10:00:00Z' },
  { id: 'LOG-042', vehicleId: 'VEH-010', driver: drivers[7], station: stations[6], recommendationType: 'optimal', energy: 27.3, cost: 327.6, status: 'accepted', timestamp: '2026-02-19T18:30:00Z' },
  { id: 'LOG-043', vehicleId: 'VEH-023', driver: drivers[8], station: stations[8], recommendationType: 'optimal', energy: 43.9, cost: 526.8, status: 'accepted', timestamp: '2026-02-19T15:10:00Z' },
  { id: 'LOG-044', vehicleId: 'VEH-004', driver: drivers[2], station: stations[1], recommendationType: 'backup', energy: 20.1, cost: 241.2, status: 'accepted', timestamp: '2026-02-19T11:45:00Z' },
  { id: 'LOG-045', vehicleId: 'VEH-017', driver: drivers[4], station: stations[3], recommendationType: 'optimal', energy: 51.7, cost: 620.4, status: 'accepted', timestamp: '2026-02-18T17:00:00Z' },
  { id: 'LOG-046', vehicleId: 'VEH-009', driver: drivers[1], station: stations[9], recommendationType: 'optimal', energy: 37.4, cost: 448.8, status: 'accepted', timestamp: '2026-02-18T14:35:00Z' },
  { id: 'LOG-047', vehicleId: 'VEH-021', driver: drivers[10], station: stations[5], recommendationType: 'optimal', energy: 0, cost: 0, potentialLoss: 60.0, status: 'declined', declineReason: declineReasons[0], declinedAt: '8 days ago', timestamp: '2026-02-18T11:20:00Z' },
  { id: 'LOG-048', vehicleId: 'VEH-013', driver: drivers[6], station: stations[7], recommendationType: 'backup', energy: 0, cost: 0, status: 'pending', timestamp: '2026-02-26T16:00:00Z' },
  { id: 'LOG-049', vehicleId: 'VEH-025', driver: drivers[7], station: stations[0], recommendationType: 'optimal', energy: 46.2, cost: 554.4, status: 'accepted', timestamp: '2026-02-17T15:50:00Z' },
  { id: 'LOG-050', vehicleId: 'VEH-001', driver: drivers[0], station: stations[2], recommendationType: 'optimal', energy: 54.5, cost: 654.0, status: 'accepted', timestamp: '2026-02-17T12:25:00Z' },
  { id: 'LOG-051', vehicleId: 'VEH-008', driver: drivers[1], station: stations[4], recommendationType: 'optimal', energy: 30.3, cost: 363.6, status: 'accepted', timestamp: '2026-02-16T17:40:00Z' },
  { id: 'LOG-052', vehicleId: 'VEH-015', driver: drivers[4], station: stations[6], recommendationType: 'backup', energy: 0, cost: 0, potentialLoss: 189.0, status: 'declined', declineReason: declineReasons[2], declinedAt: '10 days ago', timestamp: '2026-02-16T14:00:00Z' },
  { id: 'LOG-053', vehicleId: 'VEH-007', driver: drivers[6], station: stations[8], recommendationType: 'optimal', energy: 59.1, cost: 709.2, status: 'accepted', timestamp: '2026-02-15T10:30:00Z' },
];

export function filterLogs(
  logs: ChargingLog[],
  filters: {
    search: string;
    status: 'all' | 'accepted' | 'pending' | 'declined';
    dateRange: 'last-7-days' | 'last-30-days' | 'last-90-days' | 'all-time' | 'custom';
    customRange?: { start: string; end: string } | null;
  }
): ChargingLog[] {
  let filtered = logs;

  if (filters.search.trim()) {
    const query = filters.search.toLowerCase();
    filtered = filtered.filter(log =>
      log.vehicleId.toLowerCase().includes(query) ||
      log.driver.name.toLowerCase().includes(query) ||
      log.station.toLowerCase().includes(query)
    );
  }

  if (filters.status !== 'all') {
    filtered = filtered.filter(log => log.status === filters.status);
  }

  const now = new Date();
  if (filters.dateRange !== 'all-time') {
    const ranges: Record<string, number> = {
      'last-7-days': 7,
      'last-30-days': 30,
      'last-90-days': 90,
    };
    if (filters.dateRange in ranges) {
      const days = ranges[filters.dateRange];
      const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
      filtered = filtered.filter(log => new Date(log.timestamp) >= cutoff);
    }
  }

  return filtered.sort((a, b) =>
    new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

export function calculateStats(logs: ChargingLog[]) {
  const acceptedLogs = logs.filter(l => l.status === 'accepted');
  const totalEnergy = acceptedLogs.reduce((sum, log) => sum + log.energy, 0);
  const activeVehicles = new Set(logs.map(log => log.vehicleId)).size;
  const GRID_PRICE_PER_KWH = 12;
  const totalCost = acceptedLogs.reduce((sum, log) => sum + log.cost, 0);
  const gridCost = totalEnergy * GRID_PRICE_PER_KWH;
  const avgCostSavings = gridCost > 0 ? ((gridCost - totalCost) / gridCost) * 100 : 0;
  const avgEnergyPerSession = totalEnergy / (acceptedLogs.length || 1);
  const peakCapacity = 60;
  const gridLoadFactor = avgEnergyPerSession / peakCapacity;

  return {
    totalEnergy: Math.round(totalEnergy),
    activeVehicles,
    avgCostSavings,
    gridLoadFactor,
  };
}
