import { useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { BatteryIndicator } from "./BatteryIndicator";
import { StatusBadge } from "./StatusBadge";
import { cn } from "@/lib/utils";
import { Car, Navigation } from "lucide-react";
import gsap from "gsap";
import type { Vehicle } from "@/shared/types";

interface VehicleCardProps {
  vehicle: Vehicle;
  isSelected?: boolean;
  onClick?: () => void;
  index?: number;
}

export function VehicleCard({ vehicle, isSelected, onClick, index = 0 }: VehicleCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!cardRef.current) return;
    gsap.fromTo(
      cardRef.current,
      { y: 30, opacity: 0, scale: 0.97 },
      {
        y: 0,
        opacity: 1,
        scale: 1,
        duration: 0.5,
        delay: index * 0.08,
        ease: "back.out(1.4)",
      }
    );
  }, [index]);

  return (
    <Card
      ref={cardRef}
      className={cn(
        "p-4 cursor-pointer transition-all duration-200",
        isSelected && "ring-1 ring-volt-cyan-500/50"
      )}
      onClick={onClick}
      data-testid={`card-vehicle-${vehicle.id}`}
    >
      <div className="flex items-start justify-between gap-1 mb-3">
        <div className="flex items-center gap-2.5">
          <div
            className={cn(
              "w-8 h-8 rounded-md flex items-center justify-center",
              vehicle.status === "charging"
                ? "bg-volt-cyan-500/15 dark:bg-volt-cyan-500/20"
                : "bg-muted"
            )}
          >
            <Car className={cn(
              "w-4 h-4",
              vehicle.status === "charging" ? "text-volt-cyan-500" : "text-muted-foreground"
            )} />
          </div>
          <div>
            <p className="text-sm font-semibold font-mono tracking-wide" data-testid={`text-vehicle-id-${vehicle.id}`}>
              {vehicle.vehicleIdentifier}
            </p>
            <p className="text-[10px] text-muted-foreground">
              {vehicle.batteryCapacityKwh} kWh
            </p>
          </div>
        </div>
        <StatusBadge status={vehicle.status} testId={`badge-status-${vehicle.id}`} />
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Battery</span>
          <BatteryIndicator soc={vehicle.currentSoc} size="sm" />
        </div>

        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Range</span>
          <span className="text-xs font-mono text-muted-foreground">
            ~{Math.round(vehicle.currentSoc / 100 * vehicle.batteryCapacityKwh * vehicle.efficiencyKmPerKwh)} km
          </span>
        </div>

        {vehicle.latitude && vehicle.longitude && (
          <div className="flex items-center gap-1 pt-1">
            <Navigation className="w-3 h-3 text-muted-foreground" />
            <span className="text-[10px] text-muted-foreground font-mono">
              {vehicle.latitude.toFixed(4)}, {vehicle.longitude.toFixed(4)}
            </span>
          </div>
        )}
      </div>
    </Card>
  );
}
