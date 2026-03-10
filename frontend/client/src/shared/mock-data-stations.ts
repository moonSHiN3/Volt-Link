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

export const mockCPOStations: CPOStation[] = [
  {
    id: 'STN-001',
    name: 'Tech Park Station',
    location: { address: '123 Tech Park Road', city: 'Bangalore', state: 'Karnataka', postalCode: '560001', coordinates: { lat: 12.9716, lng: 77.5946 } },
    chargingPoints: { total: 6, ac: 4, dc: 2 },
    availability: { available: 3, occupied: 2, offline: 1 },
    utilization: 65,
    rating: '4.3',
    status: 'online',
    type: 'public',
    amenities: ['WiFi', 'Cafe', 'Restroom'],
    connectorTypes: ['Type 2', 'CCS', 'CHAdeMO'],
  },
  {
    id: 'STN-002',
    name: 'Mall Road Charging Hub',
    location: { address: '456 Mall Road', city: 'Mumbai', state: 'Maharashtra', postalCode: '400001', coordinates: { lat: 19.076, lng: 72.8777 } },
    chargingPoints: { total: 8, ac: 5, dc: 3 },
    availability: { available: 6, occupied: 2, offline: 0 },
    utilization: 45,
    rating: '4.1',
    status: 'online',
    type: 'public',
    amenities: ['WiFi', 'Shopping', 'Restaurant'],
    connectorTypes: ['Type 2', 'CCS'],
  },
  {
    id: 'STN-003',
    name: 'HSR Layout Hub',
    location: { address: '78 HSR Main Road', city: 'Bangalore', state: 'Karnataka', postalCode: '560102', coordinates: { lat: 12.9121, lng: 77.6446 } },
    chargingPoints: { total: 10, ac: 6, dc: 4 },
    availability: { available: 7, occupied: 2, offline: 1 },
    utilization: 72,
    rating: '4.6',
    status: 'online',
    type: 'public',
    amenities: ['WiFi', 'Cafe', 'Parking'],
    connectorTypes: ['Type 2', 'CCS', 'CHAdeMO'],
  },
  {
    id: 'STN-004',
    name: 'Whitefield Corporate Park',
    location: { address: '12 ITPL Main Road', city: 'Bangalore', state: 'Karnataka', postalCode: '560066', coordinates: { lat: 12.9698, lng: 77.7499 } },
    chargingPoints: { total: 12, ac: 8, dc: 4 },
    availability: { available: 4, occupied: 6, offline: 2 },
    utilization: 83,
    rating: '3.8',
    status: 'online',
    type: 'private',
    amenities: ['WiFi', 'Restroom', 'Vending'],
    connectorTypes: ['Type 2', 'CCS'],
  },
  {
    id: 'STN-005',
    name: 'Andheri Station Hub',
    location: { address: '90 SV Road', city: 'Mumbai', state: 'Maharashtra', postalCode: '400058', coordinates: { lat: 19.1197, lng: 72.8464 } },
    chargingPoints: { total: 4, ac: 2, dc: 2 },
    availability: { available: 0, occupied: 0, offline: 4 },
    utilization: 0,
    rating: '2.4',
    status: 'offline',
    type: 'public',
    amenities: ['Parking'],
    connectorTypes: ['CCS', 'CHAdeMO'],
  },
  {
    id: 'STN-006',
    name: 'Connaught Place Station',
    location: { address: '34 Janpath', city: 'Delhi', state: 'Delhi', postalCode: '110001', coordinates: { lat: 28.6328, lng: 77.2197 } },
    chargingPoints: { total: 8, ac: 4, dc: 4 },
    availability: { available: 5, occupied: 3, offline: 0 },
    utilization: 58,
    rating: '4.5',
    status: 'online',
    type: 'public',
    amenities: ['WiFi', 'Cafe', 'Restroom', 'Shopping'],
    connectorTypes: ['Type 2', 'CCS', 'CHAdeMO'],
  },
  {
    id: 'STN-007',
    name: 'Gurgaon Cyber Hub',
    location: { address: '67 DLF Phase 3', city: 'Gurgaon', state: 'Haryana', postalCode: '122002', coordinates: { lat: 28.4943, lng: 77.0887 } },
    chargingPoints: { total: 14, ac: 8, dc: 6 },
    availability: { available: 3, occupied: 9, offline: 2 },
    utilization: 91,
    rating: '4.7',
    status: 'online',
    type: 'private',
    amenities: ['WiFi', 'Cafe', 'Restroom', 'Vending', 'Lounge'],
    connectorTypes: ['Type 2', 'CCS'],
  },
  {
    id: 'STN-008',
    name: 'Indiranagar Quick Charge',
    location: { address: '100ft Road', city: 'Bangalore', state: 'Karnataka', postalCode: '560038', coordinates: { lat: 12.9784, lng: 77.6408 } },
    chargingPoints: { total: 4, ac: 2, dc: 2 },
    availability: { available: 2, occupied: 1, offline: 1 },
    utilization: 55,
    rating: '3.2',
    status: 'maintenance',
    type: 'public',
    amenities: ['WiFi'],
    connectorTypes: ['CCS'],
  },
  {
    id: 'STN-009',
    name: 'Powai Lake Station',
    location: { address: 'Hiranandani Gardens', city: 'Mumbai', state: 'Maharashtra', postalCode: '400076', coordinates: { lat: 19.1176, lng: 72.9060 } },
    chargingPoints: { total: 6, ac: 4, dc: 2 },
    availability: { available: 4, occupied: 2, offline: 0 },
    utilization: 42,
    rating: '4.0',
    status: 'online',
    type: 'public',
    amenities: ['WiFi', 'Cafe', 'Parking'],
    connectorTypes: ['Type 2', 'CCS'],
  },
  {
    id: 'STN-010',
    name: 'Electronic City Phase 1',
    location: { address: 'Hosur Road', city: 'Bangalore', state: 'Karnataka', postalCode: '560100', coordinates: { lat: 12.8456, lng: 77.6603 } },
    chargingPoints: { total: 16, ac: 10, dc: 6 },
    availability: { available: 8, occupied: 6, offline: 2 },
    utilization: 78,
    rating: '4.4',
    status: 'online',
    type: 'public',
    amenities: ['WiFi', 'Cafe', 'Restroom', 'Parking', 'Lounge'],
    connectorTypes: ['Type 2', 'CCS', 'CHAdeMO'],
  },
  {
    id: 'STN-011',
    name: 'Nehru Place Hub',
    location: { address: 'Nehru Place Market', city: 'Delhi', state: 'Delhi', postalCode: '110019', coordinates: { lat: 28.5491, lng: 77.2533 } },
    chargingPoints: { total: 6, ac: 4, dc: 2 },
    availability: { available: 0, occupied: 0, offline: 6 },
    utilization: 0,
    rating: '2.1',
    status: 'offline',
    type: 'public',
    amenities: ['Parking'],
    connectorTypes: ['Type 2', 'CCS'],
  },
  {
    id: 'STN-012',
    name: 'Koramangala Forum',
    location: { address: 'Forum Mall Road', city: 'Bangalore', state: 'Karnataka', postalCode: '560095', coordinates: { lat: 12.9352, lng: 77.6245 } },
    chargingPoints: { total: 8, ac: 4, dc: 4 },
    availability: { available: 5, occupied: 3, offline: 0 },
    utilization: 62,
    rating: '4.2',
    status: 'online',
    type: 'public',
    amenities: ['WiFi', 'Shopping', 'Restaurant', 'Restroom'],
    connectorTypes: ['Type 2', 'CCS', 'CHAdeMO'],
  },
  {
    id: 'STN-013',
    name: 'Noida Sector 62',
    location: { address: 'Sector 62 Main Road', city: 'Noida', state: 'Uttar Pradesh', postalCode: '201301', coordinates: { lat: 28.6270, lng: 77.3650 } },
    chargingPoints: { total: 10, ac: 6, dc: 4 },
    availability: { available: 6, occupied: 3, offline: 1 },
    utilization: 52,
    rating: '3.9',
    status: 'online',
    type: 'private',
    amenities: ['WiFi', 'Cafe', 'Vending'],
    connectorTypes: ['Type 2', 'CCS'],
  },
  {
    id: 'STN-014',
    name: 'Bandra Worli Sea Link',
    location: { address: 'Bandra West', city: 'Mumbai', state: 'Maharashtra', postalCode: '400050', coordinates: { lat: 19.0440, lng: 72.8210 } },
    chargingPoints: { total: 6, ac: 4, dc: 2 },
    availability: { available: 3, occupied: 2, offline: 1 },
    utilization: 48,
    rating: '3.5',
    status: 'maintenance',
    type: 'public',
    amenities: ['WiFi', 'Parking'],
    connectorTypes: ['CCS', 'CHAdeMO'],
  },
  {
    id: 'STN-015',
    name: 'MG Road Metro Station',
    location: { address: 'MG Road', city: 'Bangalore', state: 'Karnataka', postalCode: '560001', coordinates: { lat: 12.9756, lng: 77.6068 } },
    chargingPoints: { total: 4, ac: 2, dc: 2 },
    availability: { available: 2, occupied: 2, offline: 0 },
    utilization: 70,
    rating: '4.1',
    status: 'online',
    type: 'public',
    amenities: ['WiFi'],
    connectorTypes: ['Type 2', 'CCS'],
  },
  {
    id: 'STN-016',
    name: 'Dwarka Expressway Hub',
    location: { address: 'Dwarka Sector 21', city: 'Delhi', state: 'Delhi', postalCode: '110077', coordinates: { lat: 28.5568, lng: 77.0501 } },
    chargingPoints: { total: 12, ac: 6, dc: 6 },
    availability: { available: 7, occupied: 4, offline: 1 },
    utilization: 60,
    rating: '4.3',
    status: 'online',
    type: 'public',
    amenities: ['WiFi', 'Cafe', 'Restroom', 'Parking'],
    connectorTypes: ['Type 2', 'CCS', 'CHAdeMO'],
  },
  {
    id: 'STN-017',
    name: 'Hinjewadi IT Park',
    location: { address: 'Phase 1 Main Road', city: 'Pune', state: 'Maharashtra', postalCode: '411057', coordinates: { lat: 18.5913, lng: 73.7389 } },
    chargingPoints: { total: 8, ac: 4, dc: 4 },
    availability: { available: 3, occupied: 5, offline: 0 },
    utilization: 75,
    rating: '4.5',
    status: 'online',
    type: 'private',
    amenities: ['WiFi', 'Cafe', 'Lounge'],
    connectorTypes: ['Type 2', 'CCS'],
  },
  {
    id: 'STN-018',
    name: 'Kharadi EON Free Zone',
    location: { address: 'EON Free Zone', city: 'Pune', state: 'Maharashtra', postalCode: '411014', coordinates: { lat: 18.5530, lng: 73.9457 } },
    chargingPoints: { total: 6, ac: 4, dc: 2 },
    availability: { available: 4, occupied: 2, offline: 0 },
    utilization: 38,
    rating: '3.7',
    status: 'online',
    type: 'public',
    amenities: ['WiFi', 'Parking', 'Restroom'],
    connectorTypes: ['Type 2', 'CCS'],
  },
  {
    id: 'STN-019',
    name: 'Salt Lake Sector V',
    location: { address: 'Sector V Main Road', city: 'Kolkata', state: 'West Bengal', postalCode: '700091', coordinates: { lat: 22.5726, lng: 88.4345 } },
    chargingPoints: { total: 6, ac: 4, dc: 2 },
    availability: { available: 0, occupied: 0, offline: 6 },
    utilization: 0,
    rating: '2.8',
    status: 'offline',
    type: 'public',
    amenities: ['Parking'],
    connectorTypes: ['Type 2', 'CCS'],
  },
  {
    id: 'STN-020',
    name: 'Marathahalli Bridge Hub',
    location: { address: 'ORR Main Road', city: 'Bangalore', state: 'Karnataka', postalCode: '560037', coordinates: { lat: 12.9591, lng: 77.6974 } },
    chargingPoints: { total: 10, ac: 6, dc: 4 },
    availability: { available: 5, occupied: 4, offline: 1 },
    utilization: 68,
    rating: '4.0',
    status: 'online',
    type: 'public',
    amenities: ['WiFi', 'Cafe', 'Restroom'],
    connectorTypes: ['Type 2', 'CCS', 'CHAdeMO'],
  },
  {
    id: 'STN-021',
    name: 'HITEC City Hyderabad',
    location: { address: 'HITEC City Main Road', city: 'Hyderabad', state: 'Telangana', postalCode: '500081', coordinates: { lat: 17.4474, lng: 78.3762 } },
    chargingPoints: { total: 14, ac: 8, dc: 6 },
    availability: { available: 9, occupied: 4, offline: 1 },
    utilization: 55,
    rating: '4.6',
    status: 'online',
    type: 'public',
    amenities: ['WiFi', 'Cafe', 'Restroom', 'Shopping', 'Lounge'],
    connectorTypes: ['Type 2', 'CCS', 'CHAdeMO'],
  },
  {
    id: 'STN-022',
    name: 'Anna Nagar Station',
    location: { address: '2nd Avenue', city: 'Chennai', state: 'Tamil Nadu', postalCode: '600040', coordinates: { lat: 13.0850, lng: 80.2101 } },
    chargingPoints: { total: 6, ac: 4, dc: 2 },
    availability: { available: 2, occupied: 3, offline: 1 },
    utilization: 60,
    rating: '3.4',
    status: 'maintenance',
    type: 'public',
    amenities: ['WiFi', 'Parking'],
    connectorTypes: ['Type 2', 'CCS'],
  },
  {
    id: 'STN-023',
    name: 'Jubilee Hills Hub',
    location: { address: 'Road No. 36', city: 'Hyderabad', state: 'Telangana', postalCode: '500033', coordinates: { lat: 17.4318, lng: 78.4073 } },
    chargingPoints: { total: 8, ac: 4, dc: 4 },
    availability: { available: 6, occupied: 2, offline: 0 },
    utilization: 40,
    rating: '4.4',
    status: 'online',
    type: 'public',
    amenities: ['WiFi', 'Cafe', 'Restaurant'],
    connectorTypes: ['Type 2', 'CCS'],
  },
  {
    id: 'STN-024',
    name: 'Guindy Industrial Estate',
    location: { address: 'Mount Poonamallee Road', city: 'Chennai', state: 'Tamil Nadu', postalCode: '600032', coordinates: { lat: 13.0067, lng: 80.2206 } },
    chargingPoints: { total: 10, ac: 6, dc: 4 },
    availability: { available: 7, occupied: 2, offline: 1 },
    utilization: 35,
    rating: '3.6',
    status: 'online',
    type: 'private',
    amenities: ['WiFi', 'Restroom', 'Vending'],
    connectorTypes: ['Type 2', 'CCS'],
  },
];

export interface StationStatusData {
  id: string;
  name: string;
  total: number;
  occupied: number;
  available: number;
}

export const mockStationStatus: StationStatusData[] = [
  { id: "STN-001", name: "Tech Park Station", total: 10, occupied: 8, available: 2 },
  { id: "STN-002", name: "Mall Road Hub", total: 10, occupied: 6, available: 4 },
  { id: "STN-003", name: "Airport Road CS", total: 10, occupied: 3, available: 7 },
  { id: "STN-004", name: "Central Plaza CS", total: 10, occupied: 10, available: 0 },
];

export function filterCPOStations(
  stations: CPOStation[],
  filters: {
    search: string;
    status: 'all' | 'online' | 'offline' | 'maintenance';
    location: string;
  }
): CPOStation[] {
  let filtered = stations;

  if (filters.search.trim()) {
    const query = filters.search.toLowerCase();
    filtered = filtered.filter(s =>
      s.name.toLowerCase().includes(query) ||
      s.location.city.toLowerCase().includes(query) ||
      s.location.address.toLowerCase().includes(query)
    );
  }

  if (filters.status !== 'all') {
    filtered = filtered.filter(s => s.status === filters.status);
  }

  if (filters.location !== 'all') {
    filtered = filtered.filter(s => s.location.city === filters.location);
  }

  return filtered;
}
