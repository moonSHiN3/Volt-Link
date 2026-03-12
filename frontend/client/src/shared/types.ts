export type UserRole = 'FLEET_MGR' | 'CPO_MGR' | 'DISCOM_MGR' | 'DRIVER' | 'NORMAL_USER' | 'SUPER_ADMIN';

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Fleet {
  id: string;
  name: string;
  description?: string;
  fleetManagerId: string;
  totalVehicles: number;
  activeVehicles: number;
  createdAt: string;
  updatedAt: string;
}

export interface Vehicle {
  id: string;
  fleetId: string;
  vehicleIdentifier: string;
  licensePlate?: string;
  make?: string;
  model?: string;
  batteryCapacityKwh: number;
  efficiencyKmPerKwh: number;
  currentSoc: number;
  status: 'active' | 'charging' | 'idle' | 'maintenance' | 'offline';
  isAvailable: boolean;
  latitude?: number;
  longitude?: number;
  city?: string;
  zone?: string;
  lastLocationUpdate?: string;
  createdAt: string;
  updatedAt: string;
  driver?: {
    id: string;
    name: string;
  };
}

export interface ChargingStation {
  id: string;
  name: string;
  cpoId: string;
  cpoName: string;
  city: string;
  latitude: number;
  longitude: number;
  availableChargers: number;
  totalChargers: number;
  pricePerKwh: number;
  gridWindow: 'peak' | 'off-peak';
  createdAt: string;
}

export interface ChargingSession {
  id: string;
  connectorId: string;
  userId: string;
  fleetId: string;
  vehicleId: string;
  startTime: string;
  endTime?: string;
  kwh?: number;
  totalCost?: number;
  status: 'active' | 'completed' | 'failed';
  currentSoc?: number;
  chargingRateKw?: number;
}

export interface Recommendation {
  id: string;
  vehicleId: string;
  stationId: string;
  stationName: string;
  type: 'CHARGE_NOW' | 'CHARGE_LATER';
  reasonSummary: string;
  predictedCost: number;
  predictedWaitTime: number;
  status: 'ACCEPTED' | 'REJECTED' | 'WAITING';
  createdAt: string;
}

export interface FleetAnalytics {
  fleetId: string;
  totalVehicles: number;
  activeVehicles: number;
  chargingVehicles: number;
  lowBatteryVehicles: number;
  averageSoc: number;
  todayChargingCost: number;
  monthlyChargingCost: number;
  costSavingsVsPeak: number;
  totalEnergyKwh: number;
  gridLoadFactor: number;
}

export interface DriverComplianceLog {
  id: number;
  userId: number;
  vehicleId: string;
  recommendationId: string;
  costDifference: number;
  complianceStatus: 'compliant' | 'non_compliant' | 'pending';
  reason: string;
  createdAt: string;
  user?: {
    id: number;
    name: string;
  };
  vehicle?: {
    id: string;
    licensePlate?: string;
    make?: string;
    model?: string;
  };
  recommendation?: {
    id: string;
    type: 'CHARGE_NOW' | 'CHARGE_LATER';
    reasonSummary: string;
    predictedCost: number;
    predictedKwh: number;
    predictedWaitTime: number;
    predictedRevenueLoss: number;
    evse?: {
      id: string;
      locationId: string;
    };
  };
}

export interface CostDataPoint {
  date: string;
  actual: number;
  predicted: number;
  savings: number;
}

export interface UsageDataPoint {
  hour: string;
  kwh: number;
  vehicles: number;
  solar?: number;
  wind?: number;
  nonRenewable?: number;
}

export interface Alert {
  id: string;
  type: 'critical' | 'warning' | 'info';
  title: string;
  message: string;
  vehicleId?: string;
  timestamp: string;
  isRead: boolean;
}

export type ExtendedVehicle = {
  id: string;
  licensePlate?: string;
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
    id: string;
    name: string;
  };
  status: 'in-service' | 'maintenance' | 'offline';
  lastUpdate: string;
};



export interface DiscomDashboardInsights {
  total_generation_kw: number;
  total_consumption_kw: number;
  start_date: string;
  end_date: string;
}

export interface DiscomPowerGeneration {
  id: number;
  date: string;
  energy_source_id: string;
  generation_kw: number;
  time_of_day: string;
  energy_source?: {
    id: string;
    name: string;
    category: string;
  };
}

export interface CPOConsumption {
  id: number;
  date: string;
  cpo_location_id: number;
  net_consumption: number;
  energy_source_id?: string;
  cpo_location?: {
    id: number;
    name: string;
    grid_location_id?: string;
    grid_location?: {
      id: string;
      name: string;
    };
  };
}

export interface DiscomRevenue {
  date: string;
  cpo_location_id: number;
  cpo_name?: string;
  grid_location_id: string;
  grid_name?: string;
  revenue: number;
}

export interface DiscomDemandForecast {
  id: number;
  date: string;
  grid_location_id: string;
  forecast_kw: number;
}

export interface CPODemandForecast {
  id: number;
  date: string;
  cpo_location_id: number;
  forecast_kw: number;
  cpo_location?: {
    id: number;
    name: string;
  };
}

export interface CPOForecastWithGrid {
  cpo_location_id: number;
  grid_location_id: string;
  date: string;
  forecast_kw: number;
  cpo_name?: string;
}

export interface DiscomDemandForecastResponse {
  grid: DiscomDemandForecast[];
  cpos: CPOForecastWithGrid[];
}

export interface DiscomCreditSummary {
  transaction_type: string;
  total_amount: number;
}

export interface EnergyCreditAccount {
  account_id: number;
  user_id: number;
  current_balance: number;
}

export interface EnergyCreditLedgerEntry {
  id: number;
  account_id: number;
  entry_type: 'credit' | 'debit';
  amount: number;
  reason: 'earn' | 'transfer_in' | 'transfer_out' | 'adjustment';
  energy_source_id?: string;
  counterparty_account_id?: number;
  transfer_id?: number;
  description: string;
  created_at: string;
  energy_source?: EnergySource;
  counterparty_account?: {
    id: number;
    user_id: number;
    user?: { id: number; name: string; email: string };
  };
}

export interface EnergyCreditTransfer {
  id: number;
  from_account_id: number;
  to_account_id: number;
  amount: number;
  status: 'pending' | 'completed' | 'failed';
  energy_source_id?: string;
  description: string;
  created_at: string;
  completed_at?: string;
  from_account?: {
    id: number;
    user_id: number;
    user?: { id: number; name: string; email: string };
  };
  to_account?: {
    id: number;
    user_id: number;
    user?: { id: number; name: string; email: string };
  };
  energy_source?: EnergySource;
}

export interface EnergyCreditLedgerResponse {
  entries: EnergyCreditLedgerEntry[];
  pagination: PaginationMeta;
}

export interface EnergyCreditTransfersResponse {
  transfers: EnergyCreditTransfer[];
  pagination: PaginationMeta;
}

export interface EnergySource {
  id: string;
  name: string;
  category: string;
  carbon_intensity: number;
  is_active: boolean;
  created_at: string;
}

// Fleet ONDC Energy Credits (dashboard)
export interface FleetCreditsOverview {
  current_balance: number;
  available_balance: number;
  pending_balance: number;
  total_credits_earned: number;
  total_credits_used: number;
  credits_earned_today: number;
  credits_earned_week: number;
  liquidity_usable: number;
  liquidity_pending: number;
}

export interface FleetCreditsEarnings {
  credits_earned_today: number;
  credits_earned_week: number;
  total_earned: number;
  series: { date: string; amount: number }[];
}

export interface FleetSessionCredit {
  id: string;
  start_time: string;
  end_time?: string;
  station_name: string;
  vehicle_id: number;
  credits_earned: number;
  kwh?: number;
  status: string;
  session_type: string;
  vehicle?: { id: number; license_plate?: string };
}

export interface FleetCreditsBalance {
  current_balance: number;
  available_balance: number;
  pending_balance: number;
  trend: { date: string; balance: number }[];
}

export interface FleetCreditLedgerEntry {
  id: number;
  fleet_id: string;
  order_id: string;
  counterparty: string;
  credit_amount: number;
  debit_amount: number;
  transaction_type: string;
  reference_session_id: string;
  description: string;
  created_at: string;
}

export interface FleetCreditTransfer {
  id: number;
  from_fleet_id: string;
  to_fleet_id: string;
  amount: number;
  status: 'pending' | 'completed' | 'failed';
  description: string;
  created_at: string;
  completed_at?: string;
}

export interface FleetCreditApplication {
  id: number;
  fleet_id: string;
  session_id: string;
  recharge_ref: string;
  amount: number;
  business_rule: string;
  created_at: string;
}

export interface CPOStation {
  id: string;
  name: string;
  location: {
    address: string;
    city: string;
    state: string;
    postalCode: string;
    coordinates: { lat: number; lng: number };
  };
  chargingPoints: {
    total: number;
    ac: number;
    dc: number;
  };
  availability: {
    available: number;
    occupied: number;
    offline: number;
  };
  utilization: number;
  rating: string;
  status: 'online' | 'offline' | 'maintenance';
  type: 'public' | 'private';
  amenities: string[];
  connectorTypes: string[];
}
