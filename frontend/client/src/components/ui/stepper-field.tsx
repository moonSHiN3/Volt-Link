import { useState, useCallback, useEffect } from "react";
import { Minus, Plus, Info } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";

interface StepperFieldProps {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  tooltip?: string;
  disabled?: boolean;
  showSlider?: boolean;
  sliderMaxLabel?: string;
  fieldId?: string;
  precision?: number;
  compact?: boolean;
}

export function StepperField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit = "%",
  tooltip,
  disabled,
  showSlider = false,
  sliderMaxLabel,
  fieldId,
  precision,
  compact = false,
}: StepperFieldProps) {
  const decimals = precision !== undefined ? precision : (step < 1 ? 1 : 0);
  const fmt = (v: number) => (decimals > 0 ? v.toFixed(decimals) : String(v));
  const [inputValue, setInputValue] = useState(fmt(value));
  const [isFocused, setIsFocused] = useState(false);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  }, []);

  const handleInputBlur = useCallback(() => {
    setIsFocused(false);
    const parsed = parseFloat(inputValue);
    if (!isNaN(parsed)) {
      const clamped = Math.min(max, Math.max(min, Number(parsed.toFixed(2))));
      onChange(clamped);
      setInputValue(fmt(clamped));
    } else {
      setInputValue(fmt(value));
    }
  }, [inputValue, min, max, value, onChange, fmt]);

  const handleInputKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Enter") (e.target as HTMLInputElement).blur();
  }, []);

  useEffect(() => {
    if (!isFocused) setInputValue(fmt(value));
  }, [value, isFocused]);

  const decrement = useCallback(() => {
    const next = Math.max(min, Number((value - step).toFixed(2)));
    onChange(next);
  }, [value, min, step, onChange]);

  const increment = useCallback(() => {
    const next = Math.min(max, Number((value + step).toFixed(2)));
    onChange(next);
  }, [value, max, step, onChange]);

  const handleSliderChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = Number(parseFloat(e.target.value).toFixed(2));
    onChange(v);
  }, [onChange]);

  const testId = fieldId || label.toLowerCase().replace(/[\s/]+/g, "-");

  return (
    <div className={cn(!compact && "p-4 rounded-lg bg-muted/20 border border-border/30", disabled && "opacity-50 pointer-events-none")}>
      <div className={cn("flex items-center justify-between", showSlider && "mb-4", compact && "gap-2")}>
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-muted-foreground font-heading tracking-[0.02em]">{label}</span>
          {tooltip && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button type="button" className="inline-flex" aria-label={`Info about ${label}`}>
                  <Info className="w-3.5 h-3.5 text-muted-foreground" weight="duotone" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-[220px] text-left">{tooltip}</TooltipContent>
            </Tooltip>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={decrement}
            disabled={disabled || value <= min}
            aria-label={`Decrease ${label}`}
            className="w-8 h-8 rounded-md border border-border/50 bg-muted/30 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            data-testid={`btn-dec-${testId}`}
          >
            <Minus className="w-3.5 h-3.5" weight="bold" />
          </button>
          <div className="min-w-[72px] h-8 rounded-md border border-border/50 bg-background flex items-center justify-center px-2 stepper-input-wrap" aria-live="polite">
            <input
              type="text"
              value={isFocused ? inputValue : `${fmt(value)}${unit}`}
              onChange={handleInputChange}
              onFocus={(e) => { setIsFocused(true); setInputValue(fmt(value)); e.target.select(); }}
              onBlur={handleInputBlur}
              onKeyDown={handleInputKeyDown}
              className="stepper-value-input w-full bg-transparent text-center text-base font-bold font-display tabular-nums outline-none border-none"
              data-testid={`input-${testId}`}
            />
          </div>
          <button
            onClick={increment}
            disabled={disabled || value >= max}
            aria-label={`Increase ${label}`}
            className="w-8 h-8 rounded-md border border-border/50 bg-muted/30 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            data-testid={`btn-inc-${testId}`}
          >
            <Plus className="w-3.5 h-3.5" weight="bold" />
          </button>
        </div>
      </div>
      {showSlider && (
        <>
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={handleSliderChange}
            className="stepper-range-slider w-full"
            style={{ "--slider-fill": `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties}
            disabled={disabled}
          />
          <div className="flex items-center justify-between text-xs text-muted-foreground mt-[12px]">
            <span className="text-[14px] font-medium">{fmt(min)}{unit}</span>
            <span className="text-[14px] font-medium">{sliderMaxLabel || "max"}: {fmt(max)}{unit}</span>
          </div>
        </>
      )}
    </div>
  );
}
