import { useState } from "react";
import { CaretDown } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type TimeRange = "7d" | "30d" | "90d";

const TIME_OPTIONS: { value: TimeRange; label: string }[] = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
];

interface TimeRangeFilterProps {
  value: TimeRange;
  onChange: (value: TimeRange) => void;
  variant?: "tabs" | "dropdown";
  testId?: string;
}

export function TimeRangeFilter({
  value,
  onChange,
  variant = "tabs",
  testId = "filter-timerange",
}: TimeRangeFilterProps) {
  const [open, setOpen] = useState(false);

  if (variant === "tabs") {
    return (
      <div className="flex items-center gap-1" data-testid={testId}>
        {TIME_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            className={cn("tab-button", value === opt.value && "active")}
            onClick={() => onChange(opt.value)}
            data-testid={`${testId}-${opt.value}`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    );
  }

  const activeLabel = TIME_OPTIONS.find((o) => o.value === value)?.label ?? "7D";

  return (
    <div className="relative" data-testid={testId}>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen((v) => !v)}
        data-testid={`${testId}-trigger`}
      >
        {activeLabel}
        <CaretDown className="w-3.5 h-3.5" weight="bold" />
      </Button>
      {open && (
        <>
          <div className="fixed inset-0 z-[999]" onClick={() => setOpen(false)} />
          <div className="absolute top-full right-0 mt-2 z-[1000]">
            <div className="card-with-corners p-2 w-32">
              <div className="corner-accents" aria-hidden="true" />
              {TIME_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  className={cn("action-menu-item", value === opt.value && "bg-muted")}
                  onClick={() => { onChange(opt.value); setOpen(false); }}
                  data-testid={`${testId}-${opt.value}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export type { TimeRange };
