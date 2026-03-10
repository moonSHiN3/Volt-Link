import { useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { BatteryIndicator } from "./BatteryIndicator";
import { StatusBadge } from "./StatusBadge";
import { cn } from "@/lib/utils";
import { Navigation } from "lucide-react";
import { getVehicleImageUrl } from "@/lib/vehicleImages";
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

  const imageUrl = getVehicleImageUrl(vehicle.id);

  return (
    <Card
      ref={cardRef}
      className={cn(
        "p-5 cursor-pointer transition-all duration-300 hover-elevate rounded-lg border-border",
        isSelected && "ring-1 ring-eco-green-500/30"
      )}
      onClick={onClick}
      data-testid={`card-vehicle-${vehicle.id}`}
    >
      <div className="flex items-start justify-between gap-2 mb-4">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "w-16 h-10 rounded-sm overflow-hidden shrink-0",
              vehicle.status === "charging" ? "ring-1 ring-eco-green-500/40" : ""
            )}
          >
            <img
              src={imageUrl}
              alt={vehicle.vehicleIdentifier}
              className="w-full h-full object-cover"
              loading="lazy"
              data-testid={`img-vehicle-${vehicle.id}`}
            />
          </div>
          <div>
            <p className="text-sm font-semibold font-display tabular-nums tracking-wide" data-testid={`text-vehicle-id-${vehicle.id}`}>
              {vehicle.licensePlate || vehicle.vehicleIdentifier || "Unknown"}
            </p>
            <p className="text-micro text-neutral-teal-300 font-display tabular-nums mt-0.5">
              {vehicle.batteryCapacityKwh} kWh
            </p>
          </div>
        </div>
        <StatusBadge status={vehicle.status} testId={`badge-status-${vehicle.id}`} />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm text-neutral-teal-300 uppercase tracking-wider">Battery</span>
          <BatteryIndicator soc={vehicle.currentSoc} size="sm" />
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-sm text-neutral-teal-300 uppercase tracking-wider">Range</span>
          <span className="text-sm font-display tabular-nums text-neutral-teal-300">
            ~{Math.round(vehicle.currentSoc / 100 * vehicle.batteryCapacityKwh * vehicle.efficiencyKmPerKwh)} km
          </span>
        </div>

        {vehicle.latitude && vehicle.longitude && (
          <div className="flex items-center gap-1.5 pt-1 border-t border-border/30">
            <Navigation className="w-3 h-3 text-neutral-teal-300" />
            <span className="text-sm text-neutral-teal-300 font-display tabular-nums">
              {vehicle.latitude.toFixed(4)}, {vehicle.longitude.toFixed(4)}
            </span>
          </div>
        )}
      </div>
    </Card>
  );
}
