import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Clock, Zap, IndianRupee, Check, X } from "lucide-react";
import type { Recommendation } from "@/shared/types";

interface RecommendationCardProps {
  recommendation: Recommendation;
  onAccept?: (id: string) => void;
  onReject?: (id: string) => void;
}

export function RecommendationCard({
  recommendation,
  onAccept,
  onReject,
}: RecommendationCardProps) {
  const isChargeNow = recommendation.type === "CHARGE_NOW";

  return (
    <Card
      className={cn(
        "p-4 transition-all duration-200",
        isChargeNow && "ring-1 ring-volt-cyan-500/20"
      )}
      data-testid={`card-recommendation-${recommendation.id}`}
    >
      <div className="flex items-start justify-between gap-1 mb-3">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "w-7 h-7 rounded-md flex items-center justify-center",
              isChargeNow
                ? "bg-volt-cyan-500/15 dark:bg-volt-cyan-500/20"
                : "bg-muted"
            )}
          >
            {isChargeNow ? (
              <Zap className="w-3.5 h-3.5 text-volt-cyan-500" />
            ) : (
              <Clock className="w-3.5 h-3.5 text-muted-foreground" />
            )}
          </div>
          <div>
            <p className="text-xs font-semibold">{recommendation.stationName}</p>
            <Badge
              variant="outline"
              className={cn(
                "text-[9px] mt-0.5 border-transparent",
                isChargeNow
                  ? "bg-volt-cyan-500/15 text-volt-cyan-600 dark:text-volt-cyan-300"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {isChargeNow ? "Charge Now" : "Charge Later"}
            </Badge>
          </div>
        </div>
      </div>

      <p className="text-[11px] text-muted-foreground mb-3">
        {recommendation.reasonSummary}
      </p>

      <div className="flex items-center justify-between gap-1 mb-3">
        <div className="flex items-center gap-1">
          <IndianRupee className="w-3 h-3 text-muted-foreground" />
          <span className="text-sm font-bold font-mono">
            Rs.{recommendation.predictedCost}
          </span>
        </div>
        {recommendation.predictedWaitTime > 0 && (
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3 text-muted-foreground" />
            <span className="text-[11px] text-muted-foreground">
              {recommendation.predictedWaitTime} min wait
            </span>
          </div>
        )}
      </div>

      {recommendation.status === "WAITING" && (
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={() => onAccept?.(recommendation.id)}
            data-testid={`button-accept-${recommendation.id}`}
          >
            <Check className="w-3 h-3 mr-1" />
            Accept
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onReject?.(recommendation.id)}
            data-testid={`button-reject-${recommendation.id}`}
          >
            <X className="w-3 h-3 mr-1" />
            Decline
          </Button>
        </div>
      )}
    </Card>
  );
}
