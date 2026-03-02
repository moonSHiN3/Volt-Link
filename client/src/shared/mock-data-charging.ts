export interface ChargingSession {
  vehicleId: string;
  currentCharge: number;
  estimatedCompletion: string;
  station: string;
}

export const mockChargingSessions: ChargingSession[] = [
  {
    vehicleId: "VEH-001",
    currentCharge: 80,
    estimatedCompletion: "22 min",
    station: "Tech Park Station",
  },
  {
    vehicleId: "VEH-012",
    currentCharge: 30,
    estimatedCompletion: "1.2 hr",
    station: "Mall Road Hub",
  },
  {
    vehicleId: "VEH-025",
    currentCharge: 100,
    estimatedCompletion: "Complete",
    station: "Airport Road CS",
  },
  {
    vehicleId: "VEH-034",
    currentCharge: 55,
    estimatedCompletion: "45 min",
    station: "Central Plaza CS",
  },
  {
    vehicleId: "VEH-045",
    currentCharge: 92,
    estimatedCompletion: "8 min",
    station: "Tech Park Station",
  },
  {
    vehicleId: "VEH-067",
    currentCharge: 15,
    estimatedCompletion: "2.5 hr",
    station: "Mall Road Hub",
  },
  {
    vehicleId: "VEH-089",
    currentCharge: 68,
    estimatedCompletion: "38 min",
    station: "Airport Road CS",
  },
  {
    vehicleId: "VEH-098",
    currentCharge: 45,
    estimatedCompletion: "1 hr",
    station: "Central Plaza CS",
  },
];
