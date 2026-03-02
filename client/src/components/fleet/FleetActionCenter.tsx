import { useState } from "react";
import {
  Crosshair as PhTarget,
  WarningCircle,
  Lightning,
  Wrench,
  CheckCircle,
  Clock,
  Users,
  XCircle,
  FileText,
  CaretRight,
  NavigationArrow,
  CalendarBlank,
  Truck,
} from "@phosphor-icons/react";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { mockActionItems, type ActionItem } from "@/shared/mock-data-actions";

const actionIconMap: Record<string, PhosphorIcon> = {
  navigation: NavigationArrow,
  calendar: CalendarBlank,
  truck: Truck,
};

export function FleetActionCenter() {
  const [expandedOnMobile, setExpandedOnMobile] = useState(false);

  const urgentItems = mockActionItems.filter((item) => item.priority === "urgent");
  const todayItems = mockActionItems.filter((item) => item.priority === "today");

  const handleAction = (actionType: string, vehicleId?: string) => {
    console.log(`Action: ${actionType}`, vehicleId ? `Vehicle: ${vehicleId}` : "");
  };

  return (
    <>
      <div className="lg:hidden">
        <button
          onClick={() => setExpandedOnMobile(!expandedOnMobile)}
          className="w-full card-with-corners p-4 flex items-center justify-between"
          data-testid="button-action-center-toggle"
        >
          <div className="corner-accents" />
          <div className="flex items-center gap-2">
            <PhTarget className="w-5 h-5" weight="duotone" />
            <span className="font-bold">Action Center</span>
            <span className="px-2 py-1 rounded-full bg-red-500/20 text-red-500 text-xs font-semibold">
              {mockActionItems.length}
            </span>
          </div>
          <CaretRight
            className={`w-5 h-5 transition-transform ${expandedOnMobile ? "rotate-90" : ""}`}
            weight="bold"
          />
        </button>

        {expandedOnMobile && (
          <div className="mt-4">
            <ActionCenterContent
              urgentItems={urgentItems}
              todayItems={todayItems}
              handleAction={handleAction}
            />
          </div>
        )}
      </div>

      <div className="hidden lg:block">
        <div className="sticky top-4 z-10">
          <ActionCenterContent
            urgentItems={urgentItems}
            todayItems={todayItems}
            handleAction={handleAction}
          />
        </div>
      </div>
    </>
  );
}

function ActionCenterContent({
  urgentItems,
  todayItems,
  handleAction,
}: {
  urgentItems: ActionItem[];
  todayItems: ActionItem[];
  handleAction: (actionType: string, vehicleId?: string) => void;
}) {
  return (
    <div
      className="card-with-corners p-6 h-[580px] overflow-y-auto"
      data-testid="section-action-center"
    >
      <div className="corner-accents" />

      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold flex items-center gap-2">
          <PhTarget className="w-5 h-5" weight="duotone" />
          Action Center
        </h3>
        <span className="px-2 py-1 rounded-full bg-red-500/20 text-red-500 text-xs font-semibold font-display tabular-nums">
          {urgentItems.length + todayItems.length} items
        </span>
      </div>

      {urgentItems.length > 0 && (
        <div className="mb-6">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3 flex items-center gap-2">
            <WarningCircle className="w-4 h-4 text-red-500" weight="duotone" />
            URGENT ({urgentItems.length})
          </div>

          <div className="space-y-3">
            {urgentItems.map((item) => (
              <UrgentActionCard key={item.id} item={item} onAction={handleAction} />
            ))}
          </div>
        </div>
      )}

      {todayItems.length > 0 && (
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3 flex items-center gap-2">
            <Clock className="w-4 h-4 text-yellow-500" weight="duotone" />
            TODAY ({todayItems.length})
          </div>

          <div className="space-y-2">
            {todayItems.map((item) => (
              <TodayTaskItem key={item.id} item={item} onAction={handleAction} />
            ))}
          </div>
        </div>
      )}

      <button
        className="w-full mt-6 py-2 text-xs font-semibold text-brand-green hover:text-brand-blue transition-colors flex items-center justify-center gap-1"
        onClick={() => handleAction("view-all-tasks")}
        data-testid="button-view-all-tasks"
      >
        View All Tasks ({urgentItems.length + todayItems.length})
        <CaretRight className="w-3 h-3" weight="bold" />
      </button>
    </div>
  );
}

function UrgentActionCard({
  item,
  onAction,
}: {
  item: ActionItem;
  onAction: (actionType: string, vehicleId?: string) => void;
}) {
  const iconMap: Record<string, { Icon: typeof Lightning; color: string; bg: string; border: string; accentColor: string }> = {
    "critical-battery": { Icon: Lightning, color: "text-red-500", bg: "bg-red-500/5", border: "border-red-500/20", accentColor: "border-red-500" },
    "service-overdue": { Icon: Wrench, color: "text-orange-500", bg: "bg-orange-500/5", border: "border-orange-500/20", accentColor: "border-orange-500" },
    "charging-complete": { Icon: CheckCircle, color: "text-green-500", bg: "bg-green-500/5", border: "border-green-500/20", accentColor: "border-green-500" },
  };

  const config = iconMap[item.type] || iconMap["critical-battery"];
  const { Icon, color, bg, border, accentColor } = config;

  return (
    <div
      className={`hover-accent-card relative p-3 rounded-lg ${bg} border ${border} cursor-pointer transition-all duration-200`}
      data-testid={`card-urgent-${item.id}`}
    >
      <div className={`accent-corner accent-corner-tl ${accentColor}`} />
      <div className={`accent-corner accent-corner-tr ${accentColor}`} />
      <div className={`accent-corner accent-corner-bl ${accentColor}`} />
      <div className={`accent-corner accent-corner-br ${accentColor}`} />

      <div className="flex items-start gap-2 mb-2">
        <Icon className={`w-4 h-4 ${color} mt-0.5 flex-shrink-0`} weight="duotone" />
        <div className="flex-1">
          <div className="font-semibold text-sm">{item.vehicleId}</div>
          <div className="text-xs text-muted-foreground">{item.description}</div>
        </div>
      </div>

      {item.context && (
        <div className="text-xs text-muted-foreground mb-2">{item.context}</div>
      )}

      <div className="flex flex-col gap-2">
        {item.actions.map((action, index) => {
          const ActionIcon = action.iconName ? actionIconMap[action.iconName] : null;
          return (
            <button
              key={index}
              className={index === 0 ? "btn-primary text-xs py-1.5" : "btn-secondary text-xs py-1.5"}
              onClick={(e) => {
                e.stopPropagation();
                onAction(action.type, item.vehicleId);
              }}
              data-testid={`button-action-${item.id}-${index}`}
            >
              {ActionIcon && <ActionIcon className="w-3 h-3" weight="duotone" />}
              {action.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TodayTaskItem({
  item,
  onAction,
}: {
  item: ActionItem;
  onAction: (actionType: string, vehicleId?: string) => void;
}) {
  const iconMap: Record<string, typeof Users> = {
    "unassigned-vehicles": Users,
    "declined-recommendations": XCircle,
    "peak-charging-soon": Lightning,
    "service-approaching": Wrench,
    "daily-report": FileText,
  };

  const Icon = iconMap[item.type] || Users;

  return (
    <div
      className="hover-accent-card relative flex items-center justify-between p-2 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
      data-testid={`item-today-${item.id}`}
    >
      <div className="accent-corner accent-corner-tl border-cyan-500" />
      <div className="accent-corner accent-corner-tr border-cyan-500" />
      <div className="accent-corner accent-corner-bl border-cyan-500" />
      <div className="accent-corner accent-corner-br border-cyan-500" />

      <div className="flex items-center gap-2 flex-1">
        <Icon className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" weight="duotone" />
        <span className="text-xs">{item.description}</span>
      </div>
      <button
        className="btn-secondary text-xs px-2 py-1"
        onClick={(e) => {
          e.stopPropagation();
          onAction(item.actions[0].type);
        }}
        data-testid={`button-today-${item.id}`}
      >
        {item.actions[0].label}
      </button>
    </div>
  );
}
