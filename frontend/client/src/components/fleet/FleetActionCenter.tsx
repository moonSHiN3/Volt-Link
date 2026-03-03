import { useState } from "react";
import {
  Crosshair as PhTarget,
  WarningCircle,
  Lightning,
  Wrench,
  CheckCircle,
  Users,
  XCircle,
  FileText,
  CaretRight,
  MapPin,
  NavigationArrow,
  CalendarBlank,
  Truck,
} from "@phosphor-icons/react";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { useActionRecommendations } from "@/hooks/useApi";
import { Loader2 } from "lucide-react";

export interface ActionItem {
  id: string;
  priority: "urgent" | "today" | "normal";
  type: string;
  vehicleId?: string;
  title?: string;
  description: string;
  context?: string;
  actions: { type: string; label: string; iconName: string | null }[];
}

const MAX_ITEMS = 3;

const actionIconMap: Record<string, PhosphorIcon> = {
  navigation: NavigationArrow,
  calendar: CalendarBlank,
  truck: Truck,
};

const typeConfig: Record<string, {
  Icon: PhosphorIcon;
  color: string;
  bgColor: string;
  accentColor: string;
}> = {
  "critical-battery": {
    Icon: Lightning,
    color: "text-red-500",
    bgColor: "bg-red-500/10",
    accentColor: "border-l-red-500",
  },
  "service-overdue": {
    Icon: Wrench,
    color: "text-orange-500",
    bgColor: "bg-orange-500/10",
    accentColor: "border-l-orange-500",
  },
  "charging-complete": {
    Icon: CheckCircle,
    color: "text-green-500",
    bgColor: "bg-green-500/10",
    accentColor: "border-l-green-500",
  },
  "unassigned-vehicles": {
    Icon: Users,
    color: "text-blue-500",
    bgColor: "bg-blue-500/10",
    accentColor: "border-l-blue-500",
  },
  "declined-recommendations": {
    Icon: XCircle,
    color: "text-yellow-500",
    bgColor: "bg-yellow-500/10",
    accentColor: "border-l-yellow-500",
  },
  "peak-charging-soon": {
    Icon: Lightning,
    color: "text-cyan-500",
    bgColor: "bg-cyan-500/10",
    accentColor: "border-l-cyan-500",
  },
  "service-approaching": {
    Icon: Wrench,
    color: "text-orange-400",
    bgColor: "bg-orange-400/10",
    accentColor: "border-l-orange-400",
  },
  "daily-report": {
    Icon: FileText,
    color: "text-slate-400",
    bgColor: "bg-slate-400/10",
    accentColor: "border-l-slate-400",
  },
};

const defaultConfig = {
  Icon: WarningCircle,
  color: "text-muted-foreground",
  bgColor: "bg-muted/10",
  accentColor: "border-l-muted-foreground",
};

export function FleetActionCenter() {
  const [expandedOnMobile, setExpandedOnMobile] = useState(false);
  const { data: recommendations = [], isLoading } = useActionRecommendations();

  // Filter pending items
  const allItems: ActionItem[] = recommendations.filter(item => item.status !== 'completed' && item.status !== 'dismissed');

  // Sort by priority (urgent first)
  allItems.sort((a, b) => {
    if (a.priority === 'urgent' && b.priority !== 'urgent') return -1;
    if (a.priority !== 'urgent' && b.priority === 'urgent') return 1;
    return 0;
  });

  const displayItems = allItems.slice(0, MAX_ITEMS);

  return (
    <div className="h-full flex flex-col">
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
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-muted-foreground ml-2" />
            ) : (
              <span className="px-2 py-1 rounded-full bg-red-500/20 text-red-500 text-xs font-semibold">
                {allItems.length}
              </span>
            )}
          </div>
          <CaretRight
            className={`w-5 h-5 transition-transform ${expandedOnMobile ? "rotate-90" : ""}`}
            weight="bold"
          />
        </button>

        {expandedOnMobile && (
          <div className="mt-4">
            <ActionCenterContent items={displayItems} total={allItems.length} isLoading={isLoading} />
          </div>
        )}
      </div>

      <div className="hidden lg:flex flex-col flex-1 min-h-0">
        <ActionCenterContent items={displayItems} total={allItems.length} isLoading={isLoading} />
      </div>
    </div>
  );
}

function ActionCenterContent({
  items,
  total,
  isLoading
}: {
  items: ActionItem[];
  total: number;
  isLoading?: boolean;
}) {
  const remaining = total - MAX_ITEMS;

  return (
    <div
      className="card-with-corners p-5 flex-1 min-h-0 flex flex-col"
      data-testid="section-action-center"
    >
      <div className="corner-accents" />

      <div className="flex-1 space-y-3">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : items.length > 0 ? (
          items.map((item) => (
            <ActionItemCard key={item.id} item={item} />
          ))
        ) : (
          <div className="text-center py-6 text-muted-foreground text-sm">
            No pending actions
          </div>
        )}
      </div>

      {remaining > 0 && (
        <>
          <div className="h-px bg-white/10 my-4" />
          <button
            className="w-full py-2 text-xs font-semibold text-brand-green hover:text-brand-blue transition-colors flex items-center justify-center gap-1 hover:bg-white/5 rounded-lg"
            data-testid="button-view-all-tasks"
          >
            View All Tasks ({total})
            <CaretRight className="w-3.5 h-3.5" weight="bold" />
          </button>
        </>
      )}
    </div>
  );
}

function ActionItemCard({ item }: { item: ActionItem }) {
  const config = typeConfig[item.type] || defaultConfig;
  const { Icon, color, bgColor, accentColor } = config;
  const isUrgent = item.priority === "urgent";
  const primaryAction = item.actions[0];
  const ActionIcon = primaryAction?.iconName ? actionIconMap[primaryAction.iconName] : null;

  return (
    <div
      className={`group relative p-3.5 rounded-lg ${bgColor} border-l-4 ${accentColor} transition-all duration-200 cursor-pointer`}
      data-testid={`card-action-${item.id}`}
    >
      <div className="flex items-start gap-2.5 mb-2">
        <div className={`w-7 h-7 rounded-md ${bgColor} flex items-center justify-center flex-shrink-0`}>
          <Icon className={`w-4 h-4 ${color}`} weight="duotone" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-bold truncate">
              {item.vehicleId || item.title}
            </span>
            {isUrgent && (
              <span className="inline-flex items-center gap-0.5 text-micro text-red-500 font-bold uppercase tracking-wider flex-shrink-0">
                <WarningCircle className="w-3 h-3" weight="fill" />
                Urgent
              </span>
            )}
          </div>
        </div>
      </div>

      <p className="text-xs text-muted-foreground mb-2 line-clamp-2 leading-relaxed">
        {item.description}
      </p>

      {item.context && (
        <div className="flex items-center gap-1.5 text-micro text-muted-foreground mb-3">
          <MapPin className="w-3 h-3 flex-shrink-0" weight="duotone" />
          <span className="truncate">{item.context}</span>
        </div>
      )}

      {primaryAction && (
        <button
          className="btn-primary text-xs py-1.5 w-full flex items-center justify-center gap-1.5"
          onClick={(e) => {
            e.stopPropagation();
          }}
          data-testid={`button-action-${item.id}`}
        >
          {ActionIcon && <ActionIcon className="w-3.5 h-3.5" weight="duotone" />}
          {primaryAction.label}
        </button>
      )}
    </div>
  );
}
