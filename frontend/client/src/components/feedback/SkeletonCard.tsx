import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";

export function SkeletonMetricCard() {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-1 mb-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-4 w-4 rounded-md" />
      </div>
      <Skeleton className="h-7 w-16" />
    </Card>
  );
}

export function SkeletonVehicleCard() {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-1 mb-3">
        <div className="flex items-center gap-2.5">
          <Skeleton className="w-8 h-8 rounded-md" />
          <div>
            <Skeleton className="h-3.5 w-24 mb-1" />
            <Skeleton className="h-2.5 w-16" />
          </div>
        </div>
        <Skeleton className="h-5 w-14 rounded-full" />
      </div>
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-1">
          <Skeleton className="h-2.5 w-12" />
          <Skeleton className="h-1.5 w-20 rounded-full" />
        </div>
        <div className="flex items-center justify-between gap-1">
          <Skeleton className="h-2.5 w-10" />
          <Skeleton className="h-2.5 w-14" />
        </div>
      </div>
    </Card>
  );
}

export function SkeletonChartCard() {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-1 mb-4">
        <div>
          <Skeleton className="h-4 w-40 mb-1" />
          <Skeleton className="h-3 w-56" />
        </div>
      </div>
      <Skeleton className="h-[220px] w-full rounded-md" />
    </Card>
  );
}
