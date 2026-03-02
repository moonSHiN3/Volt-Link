export interface ActionItem {
  id: string;
  priority: "urgent" | "today";
  type: string;
  vehicleId?: string;
  title?: string;
  description: string;
  context?: string;
  actions: { type: string; label: string; iconName: string | null }[];
}

export const mockActionItems: ActionItem[] = [
  {
    id: "action-1",
    priority: "urgent",
    type: "critical-battery",
    vehicleId: "VEH-012",
    description: "Critical battery (12%) - needs immediate charging",
    context: "Zone A-12 \u2022 Tech Park Station (8 min away)",
    actions: [
      { type: "route-to-station", label: "Route to Station", iconName: "navigation" },
    ],
  },
  {
    id: "action-2",
    priority: "urgent",
    type: "service-overdue",
    vehicleId: "VEH-D523",
    description: "Service overdue by 50 km - brake inspection required",
    context: "Last service: 45 days ago",
    actions: [
      { type: "schedule-service", label: "Schedule Now", iconName: "calendar" },
    ],
  },
  {
    id: "action-3",
    priority: "urgent",
    type: "charging-complete",
    vehicleId: "VEH-E789",
    description: "Charging complete (100%) - ready for dispatch",
    context: "Tech Park Station \u2022 Available since 15 min ago",
    actions: [
      { type: "assign-route", label: "Assign Route", iconName: "truck" },
    ],
  },
  {
    id: "action-4",
    priority: "today",
    type: "unassigned-vehicles",
    title: "3 vehicles need drivers",
    description: "VEH-045, VEH-067, VEH-089 are ready but unassigned",
    context: "All vehicles fully charged and available",
    actions: [
      { type: "auto-assign-drivers", label: "Auto-Assign Drivers", iconName: null },
    ],
  },
  {
    id: "action-5",
    priority: "today",
    type: "declined-recommendations",
    title: "2 charging recommendations declined",
    description: "Drivers declined optimal charging suggestions",
    context: "VEH-012 (maintenance), VEH-025 (traffic delay)",
    actions: [
      { type: "review-declines", label: "Review Reasons", iconName: null },
    ],
  },
  {
    id: "action-6",
    priority: "today",
    type: "peak-charging-soon",
    title: "Peak charging window in 2 hours",
    description: "Off-peak rates ending soon - 5 vehicles need charging",
    context: "Current rate: \u20B96.20/kWh \u2022 Peak rate: \u20B98.50/kWh",
    actions: [
      { type: "prepare-fleet", label: "Prepare Fleet", iconName: null },
    ],
  },
  {
    id: "action-7",
    priority: "today",
    type: "service-approaching",
    title: "5 vehicles approaching service due",
    description: "Service due within next 200 km for multiple vehicles",
    context: "VEH-F123, VEH-G456, VEH-H789, VEH-J012, VEH-K345",
    actions: [
      { type: "plan-schedule", label: "Plan Maintenance", iconName: null },
    ],
  },
  {
    id: "action-8",
    priority: "today",
    type: "daily-report",
    title: "Daily fleet report ready",
    description: "Performance summary and cost analysis available",
    context: "Generated 10 minutes ago",
    actions: [
      { type: "view-report", label: "View Report", iconName: null },
    ],
  },
];
