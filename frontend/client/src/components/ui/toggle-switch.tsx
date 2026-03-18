import { cn } from "@/lib/utils";

interface ToggleSwitchProps {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
  "aria-label"?: string;
  "data-testid"?: string;
  className?: string;
}

export function ToggleSwitch({
  enabled,
  onChange,
  className,
  ...props
}: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={() => onChange(!enabled)}
      className={cn(
        "relative w-10 h-[22px] rounded-full transition-colors",
        enabled ? "bg-eco-teal-500" : "bg-neutral-teal-700",
        className
      )}
      {...props}
    >
      <span
        className={cn(
          "absolute top-[3px] w-4 h-4 rounded-full bg-white transition-transform",
          enabled ? "left-[22px]" : "left-[3px]"
        )}
      />
    </button>
  );
}
