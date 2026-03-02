export interface ActionItem {
  id: string;
  priority: "urgent" | "today";
  type: string;
  vehicleId?: string;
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
    description: "Critical battery (12%)",
    context: "Zone A-12 \u2022 Tech Park (8 min)",
    actions: [
      { type: "route-to-station", label: "Route to Station", iconName: "navigation" },
      { type: "assign-driver", label: "Assign Driver", iconName: null },
    ],
  },
  {
    id: "action-2",
    priority: "urgent",
    type: "service-overdue",
    vehicleId: "VEH-D523",
    description: "Service overdue (50 km)",
    context: "Next: Brake inspection",
    actions: [
      { type: "schedule-service", label: "Schedule Now", iconName: "calendar" },
      { type: "notify-driver", label: "Notify Driver", iconName: null },
    ],
  },
  {
    id: "action-3",
    priority: "urgent",
    type: "charging-complete",
    vehicleId: "VEH-E789",
    description: "Charging complete (100%)",
    context: "Tech Park Station \u2022 Ready for dispatch",
    actions: [
      { type: "assign-route", label: "Assign Route", iconName: "truck" },
      { type: "mark-available", label: "Mark Available", iconName: null },
    ],
  },
  {
    id: "action-4",
    priority: "today",
    type: "unassigned-vehicles",
    description: "3 vehicles need driver assignment",
    actions: [{ type: "auto-assign-drivers", label: "Assign", iconName: null }],
  },
  {
    id: "action-5",
    priority: "today",
    type: "declined-recommendations",
    description: "2 declined charging recommendations",
    actions: [{ type: "review-declines", label: "Review", iconName: null }],
  },
  {
    id: "action-6",
    priority: "today",
    type: "peak-charging-soon",
    description: "Peak charging window in 2 hours",
    actions: [{ type: "prepare-fleet", label: "Prepare", iconName: null }],
  },
  {
    id: "action-7",
    priority: "today",
    type: "service-approaching",
    description: "5 vehicles approaching service due",
    actions: [{ type: "plan-schedule", label: "Plan", iconName: null }],
  },
  {
    id: "action-8",
    priority: "today",
    type: "daily-report",
    description: "Daily report ready",
    actions: [{ type: "view-report", label: "View", iconName: null }],
  },
];
