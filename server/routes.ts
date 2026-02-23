import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";

const mockVehicles = [
  { id: 'VH001', fleetId: 'FLEET001', vehicleIdentifier: 'KA01AB1234', batteryCapacityKwh: 30.2, efficiencyKmPerKwh: 6.59, currentSoc: 15, status: 'active', isAvailable: true, latitude: 12.9716, longitude: 77.5946, lastLocationUpdate: new Date().toISOString(), createdAt: '2024-01-01', updatedAt: new Date().toISOString() },
  { id: 'VH002', fleetId: 'FLEET001', vehicleIdentifier: 'KA01AB5678', batteryCapacityKwh: 30.2, efficiencyKmPerKwh: 6.59, currentSoc: 85, status: 'charging', isAvailable: true, latitude: 12.9352, longitude: 77.6245, lastLocationUpdate: new Date().toISOString(), createdAt: '2024-01-01', updatedAt: new Date().toISOString() },
  { id: 'VH003', fleetId: 'FLEET001', vehicleIdentifier: 'KA01AB9999', batteryCapacityKwh: 30.2, efficiencyKmPerKwh: 6.59, currentSoc: 45, status: 'active', isAvailable: true, latitude: 12.9141, longitude: 77.6411, lastLocationUpdate: new Date().toISOString(), createdAt: '2024-01-01', updatedAt: new Date().toISOString() },
  { id: 'VH004', fleetId: 'FLEET001', vehicleIdentifier: 'KA01CD2233', batteryCapacityKwh: 40.0, efficiencyKmPerKwh: 7.12, currentSoc: 72, status: 'idle', isAvailable: true, latitude: 12.9600, longitude: 77.5800, lastLocationUpdate: new Date().toISOString(), createdAt: '2024-02-15', updatedAt: new Date().toISOString() },
  { id: 'VH005', fleetId: 'FLEET001', vehicleIdentifier: 'KA01EF4455', batteryCapacityKwh: 30.2, efficiencyKmPerKwh: 6.59, currentSoc: 8, status: 'active', isAvailable: true, latitude: 12.9500, longitude: 77.6100, lastLocationUpdate: new Date().toISOString(), createdAt: '2024-03-01', updatedAt: new Date().toISOString() },
  { id: 'VH006', fleetId: 'FLEET001', vehicleIdentifier: 'KA01GH6677', batteryCapacityKwh: 40.0, efficiencyKmPerKwh: 7.12, currentSoc: 62, status: 'maintenance', isAvailable: false, latitude: 12.9800, longitude: 77.5700, lastLocationUpdate: new Date().toISOString(), createdAt: '2024-01-20', updatedAt: new Date().toISOString() },
];

const mockStations = [
  { id: 'STN001', name: 'Statiq Koramangala Hub', cpoId: 'CPO001', cpoName: 'Statiq', city: 'Bangalore', latitude: 12.9352, longitude: 77.6191, availableChargers: 3, totalChargers: 5, pricePerKwh: 12, gridWindow: 'peak', createdAt: '2024-01-01' },
  { id: 'STN002', name: 'Tata Power HSR Layout', cpoId: 'CPO002', cpoName: 'Tata Power', city: 'Bangalore', latitude: 12.9121, longitude: 77.6446, availableChargers: 2, totalChargers: 4, pricePerKwh: 8, gridWindow: 'off-peak', createdAt: '2024-01-01' },
  { id: 'STN003', name: 'Ather Grid Indiranagar', cpoId: 'CPO003', cpoName: 'Ather Energy', city: 'Bangalore', latitude: 12.9784, longitude: 77.6408, availableChargers: 4, totalChargers: 6, pricePerKwh: 10, gridWindow: 'off-peak', createdAt: '2024-02-01' },
  { id: 'STN004', name: 'ChargeZone Whitefield', cpoId: 'CPO004', cpoName: 'ChargeZone', city: 'Bangalore', latitude: 12.9698, longitude: 77.7500, availableChargers: 1, totalChargers: 3, pricePerKwh: 14, gridWindow: 'peak', createdAt: '2024-03-01' },
];

const mockRecommendations = [
  { id: 'REC001', vehicleId: 'VH001', stationId: 'STN001', stationName: 'Statiq Koramangala Hub', type: 'CHARGE_NOW', reasonSummary: 'Charge now at peak pricing', predictedCost: 450, predictedWaitTime: 0, status: 'WAITING', createdAt: new Date().toISOString() },
  { id: 'REC002', vehicleId: 'VH001', stationId: 'STN002', stationName: 'Tata Power HSR Layout', type: 'CHARGE_LATER', reasonSummary: 'Wait 2 hours for off-peak pricing and save Rs.170', predictedCost: 280, predictedWaitTime: 120, status: 'WAITING', createdAt: new Date().toISOString() },
  { id: 'REC003', vehicleId: 'VH005', stationId: 'STN003', stationName: 'Ather Grid Indiranagar', type: 'CHARGE_NOW', reasonSummary: 'Critical battery - charge immediately at nearest station', predictedCost: 320, predictedWaitTime: 5, status: 'WAITING', createdAt: new Date().toISOString() },
];

const mockAnalytics = {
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

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.get("/api/v1/fleets/:fleetId/vehicles", (req, res) => {
    const { fleetId } = req.params;
    const vehicles = mockVehicles.filter(v => v.fleetId === fleetId);
    res.json(vehicles);
  });

  app.get("/api/v1/vehicles/:id", (req, res) => {
    const vehicle = mockVehicles.find(v => v.id === req.params.id);
    if (!vehicle) return res.status(404).json({ error: "Vehicle not found" });
    res.json(vehicle);
  });

  app.get("/api/v1/vehicles/:id/recommendations", (req, res) => {
    const recs = mockRecommendations.filter(r => r.vehicleId === req.params.id);
    res.json(recs);
  });

  app.get("/api/v1/charging-stations", (_req, res) => {
    res.json(mockStations);
  });

  app.get("/api/v1/charging-stations/:id", (req, res) => {
    const station = mockStations.find(s => s.id === req.params.id);
    if (!station) return res.status(404).json({ error: "Station not found" });
    res.json(station);
  });

  app.get("/api/v1/fleets/:fleetId/analytics", (req, res) => {
    res.json(mockAnalytics);
  });

  app.get("/api/v1/fleets/:fleetId/sessions", (req, res) => {
    res.json([
      {
        id: 'SES001', connectorId: 'CON001', userId: 'USR001', fleetId: req.params.fleetId, vehicleId: 'VH002',
        startTime: new Date(Date.now() - 3600000).toISOString(), currentSoc: 85, chargingRateKw: 7.4, status: 'active',
      },
    ]);
  });

  return httpServer;
}
