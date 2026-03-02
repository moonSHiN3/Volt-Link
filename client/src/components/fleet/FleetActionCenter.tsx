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
} from "@phosphor-icons/react";
import { mockActionItems, type ActionItem } from "@/shared/mock-data-actions";

const MAX_ITEMS = 3;

export function FleetActionCenter() {
  const [expandedOnMobile, setExpandedOnMobile] = useState(false);

  const allItems = mockActionItems;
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
            <span className="px-2 py-1 rounded-full bg-red-500/20 text-red-500 text-xs font-semibold">
              {allItems.length}
            </span>
          </div>
          <CaretRight
            className={`w-5 h-5 transition-transform ${expandedOnMobile ? "rotate-90" : ""}`}
            weight="bold"
          />
        </button>

        {expandedOnMobile && (
          <div className="mt-4">
            <ActionCenterContent items={displayItems} total={allItems.length} />
          </div>
        )}
      </div>

      <div className="hidden lg:flex flex-col flex-1 min-h-0">
        <ActionCenterContent items={displayItems} total={allItems.length} />
      </div>
    </div>
  );
}

function ActionCenterContent({
  items,
  total,
}: {
  items: ActionItem[];
  total: number;
}) {
  return (
    <div className="flex flex-col flex-1 min-h-0" data-testid="section-action-center">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold flex items-center gap-2">
          <PhTarget className="w-4 h-4" weight="duotone" />
          Action Center
        </h3>
        <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-500 text-[10px] font-semibold font-display tabular-nums">
          {total}
        </span>
      </div>

      <div className="card-with-corners p-4 flex-1 min-h-0 overflow-y-auto space-y-2">
        <div className="corner-accents" />
        {items.map((item) => (
          <ActionItemCard key={item.id} item={item} />
        ))}
      </div>

      {total > MAX_ITEMS && (
        <button
          className="w-full mt-3 py-1.5 text-[10px] font-semibold text-brand-green hover:text-brand-blue transition-colors flex items-center justify-center gap-1"
          data-testid="button-view-all-tasks"
        >
          View All ({total})
          <CaretRight className="w-3 h-3" weight="bold" />
        </button>
      )}
    </div>
  );
}

function ActionItemCard({ item }: { item: ActionItem }) {
  const iconMap: Record<string, { Icon: typeof Lightning; color: string }> = {
    "critical-battery": { Icon: Lightning, color: "text-red-500" },
    "service-overdue": { Icon: Wrench, color: "text-orange-500" },
    "charging-complete": { Icon: CheckCircle, color: "text-green-500" },
    "unassigned-vehicles": { Icon: Users, color: "text-cyan-500" },
    "declined-recommendations": { Icon: XCircle, color: "text-yellow-500" },
    "peak-charging-soon": { Icon: Lightning, color: "text-amber-500" },
    "service-approaching": { Icon: Wrench, color: "text-orange-400" },
    "daily-report": { Icon: FileText, color: "text-slate-400" },
  };

  const config = iconMap[item.type] || { Icon: WarningCircle, color: "text-muted-foreground" };
  const { Icon, color } = config;
  const isUrgent = item.priority === "urgent";

  return (
    <div
      className="flex items-start gap-2.5 p-2.5 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
      data-testid={`card-action-${item.id}`}
    >
      <div className={`mt-0.5 flex-shrink-0 ${color}`}>
        <Icon className="w-4 h-4" weight="duotone" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          {item.vehicleId && (
            <span className="text-xs font-semibold truncate">{item.vehicleId}</span>
          )}
          {isUrgent && (
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
          )}
        </div>
        <p className="text-[11px] text-muted-foreground leading-tight mt-0.5 line-clamp-2">
          {item.description}
        </p>
      </div>
    </div>
  );
}
