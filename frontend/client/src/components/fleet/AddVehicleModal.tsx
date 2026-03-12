import { useState, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Car as PhCar, SpinnerGap as PhSpinner, Warning as PhWarning } from "@phosphor-icons/react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface AddVehicleForm {
  licensePlate: string;
  make: string;
  model: string;
  batteryCapacityKwh: string;
  efficiencyKmPerKwh: string;
  city: string;
  zone: string;
  type: string;
}

const INITIAL_FORM: AddVehicleForm = {
  licensePlate: "",
  make: "",
  model: "",
  batteryCapacityKwh: "",
  efficiencyKmPerKwh: "",
  city: "",
  zone: "",
  type: "",
};

const MAKES = ["Tata", "MG", "Hyundai", "Mahindra", "BYD"];

const MODELS_BY_MAKE: Record<string, string[]> = {
  Tata: ["Nexon EV Max", "Tigor EV", "Punch EV", "Tiago EV"],
  MG: ["ZS EV", "Comet EV"],
  Hyundai: ["Kona Electric", "Ioniq 5"],
  Mahindra: ["XUV400"],
  BYD: ["e6", "Atto 3", "Seal"],
};

const CITIES = ["Bangalore", "Delhi", "Mumbai", "Hyderabad", "Pune", "Chennai"];

const VEHICLE_TYPES = ["compact", "standard", "long-range", "pro", "performance"];

const LICENSE_PLATE_REGEX = /^[A-Z]{2}\d{2}[A-Z]{1,3}\d{1,4}$/;

const BATTERY_MIN = 10;
const BATTERY_MAX = 200;
const EFFICIENCY_MIN = 3;
const EFFICIENCY_MAX = 15;

interface AddVehicleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingPlates?: string[];
}

function FieldLabel({ children, required, htmlFor }: { children: React.ReactNode; required?: boolean; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="text-sm font-semibold text-muted-foreground tracking-[0.02em] mb-1.5 block">
      {children}
      {required && <span className="text-eco-green-500 ml-0.5" aria-hidden="true">*</span>}
      {required && <span className="sr-only">(required)</span>}
    </label>
  );
}

const fieldClass =
  "w-full h-10 px-3 rounded-md text-sm outline-none transition-all bg-[rgba(242,245,247,0.06)] text-[#E5EAED] border border-[rgba(242,245,247,0.08)] placeholder:text-[#7A8D9A] focus:bg-[rgba(242,245,247,0.1)] focus:border-[rgba(4,234,170,0.4)] focus:shadow-[0_0_0_3px_rgba(4,234,170,0.08)]";

const fieldErrorClass =
  "w-full h-10 px-3 rounded-md text-sm outline-none transition-all bg-[rgba(242,245,247,0.06)] text-[#E5EAED] border border-red-500/40 placeholder:text-[#7A8D9A] focus:bg-[rgba(242,245,247,0.1)] focus:border-red-500/60 focus:shadow-[0_0_0_3px_rgba(239,68,68,0.08)]";

const triggerClass =
  "h-10 rounded-md bg-[rgba(242,245,247,0.06)] border-[rgba(242,245,247,0.08)] text-[#E5EAED] data-[placeholder]:text-[#7A8D9A] focus:bg-[rgba(242,245,247,0.1)] focus:border-[rgba(4,234,170,0.4)] focus:ring-[3px] focus:ring-[rgba(4,234,170,0.08)]";

function FieldInput({
  id,
  value,
  onChange,
  placeholder,
  type = "text",
  testId,
  ariaLabel,
  hasError,
  hint,
  maxLength,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  type?: string;
  testId: string;
  ariaLabel?: string;
  hasError?: boolean;
  hint?: string;
  maxLength?: number;
}) {
  return (
    <div>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={hasError ? fieldErrorClass : fieldClass}
        data-testid={testId}
        aria-label={ariaLabel}
        aria-invalid={hasError}
        maxLength={maxLength}
      />
      {hint && !hasError && (
        <p className="text-xs text-muted-foreground mt-1">{hint}</p>
      )}
    </div>
  );
}

export function AddVehicleModal({ open, onOpenChange, existingPlates = [] }: AddVehicleModalProps) {
  const [form, setForm] = useState<AddVehicleForm>(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof AddVehicleForm, string>>>({});
  const { toast } = useToast();

  const existingPlatesSet = useMemo(
    () => new Set(existingPlates.map((p) => p.toUpperCase().replace(/\s+/g, ""))),
    [existingPlates]
  );

  const updateField = (field: keyof AddVehicleForm, value: string) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "make") {
        next.model = "";
      }
      if (field === "licensePlate") {
        next.licensePlate = value.toUpperCase().replace(/\s+/g, "");
      }
      return next;
    });
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const validate = (): boolean => {
    const errs: Partial<Record<keyof AddVehicleForm, string>> = {};
    const plate = form.licensePlate.trim().toUpperCase().replace(/\s+/g, "");

    if (!plate) {
      errs.licensePlate = "License plate is required";
    } else if (!LICENSE_PLATE_REGEX.test(plate)) {
      errs.licensePlate = "Invalid format — use e.g. KA01AB1234";
    } else if (existingPlatesSet.has(plate)) {
      errs.licensePlate = "This license plate already exists in the fleet";
    }

    if (!form.make) errs.make = "Manufacturer is required";
    if (!form.model) errs.model = "Model is required";

    const capacity = Number(form.batteryCapacityKwh);
    if (!form.batteryCapacityKwh) {
      errs.batteryCapacityKwh = "Battery capacity is required";
    } else if (isNaN(capacity) || capacity < BATTERY_MIN || capacity > BATTERY_MAX) {
      errs.batteryCapacityKwh = `Must be between ${BATTERY_MIN}–${BATTERY_MAX} kWh`;
    }

    const efficiency = Number(form.efficiencyKmPerKwh);
    if (!form.efficiencyKmPerKwh) {
      errs.efficiencyKmPerKwh = "Efficiency is required";
    } else if (isNaN(efficiency) || efficiency < EFFICIENCY_MIN || efficiency > EFFICIENCY_MAX) {
      errs.efficiencyKmPerKwh = `Must be between ${EFFICIENCY_MIN}–${EFFICIENCY_MAX} km/kWh`;
    }

    if (!form.city) errs.city = "City is required";
    if (!form.zone.trim()) errs.zone = "Zone is required";

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      await apiRequest("POST", "/api/v1/vehicles", {
        fleet_id: "FLEET001",
        license_plate: form.licensePlate.trim(),
        make: form.make,
        model: form.model,
        battery_capacity_kwh: Number(form.batteryCapacityKwh),
        efficiency_km_per_kwh: Number(form.efficiencyKmPerKwh),
        current_soc: 100,
        status: "active",
        is_available: true,
        type: form.type || "standard",
        city: form.city,
        zone: form.zone.trim(),
        latitude: 0,
        longitude: 0,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/v1/fleets"] });
      toast({ title: "Vehicle added", description: `${form.licensePlate} has been added to the fleet.` });
      setForm(INITIAL_FORM);
      setErrors({});
      onOpenChange(false);
    } catch (err: any) {
      const msg = err.message || "Something went wrong";
      if (msg.toLowerCase().includes("duplicate") || msg.toLowerCase().includes("unique")) {
        setErrors((prev) => ({ ...prev, licensePlate: "This license plate already exists in the fleet" }));
      } else {
        toast({ title: "Failed to add vehicle", description: msg, variant: "destructive" });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setForm(INITIAL_FORM);
      setErrors({});
    }
    onOpenChange(nextOpen);
  };

  const availableModels = form.make ? MODELS_BY_MAKE[form.make] || [] : [];
  const errorCount = Object.keys(errors).length;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[680px] p-0 gap-0" data-testid="modal-add-vehicle">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-neutral-teal-800/50">
          <PhCar weight="duotone" className="w-8 h-8 text-muted-foreground mb-3" />
          <DialogTitle className="text-base font-semibold font-heading">
            Add Vehicle
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground mt-2">
            Manually add a new vehicle to your fleet.
          </DialogDescription>
        </DialogHeader>

        {errorCount > 0 && (
          <div className="mx-6 mt-4 flex items-center gap-2 px-3 py-2.5 rounded-md bg-red-500/8 border border-red-500/20" role="alert" data-testid="validation-summary">
            <PhWarning weight="duotone" className="w-4 h-4 text-red-500 shrink-0" />
            <span className="text-sm text-red-500">Please fix {errorCount} {errorCount === 1 ? "error" : "errors"} below</span>
          </div>
        )}

        <div className="px-6 py-5 space-y-4 max-h-[60vh] overflow-y-auto">
          <div>
            <FieldLabel required htmlFor="field-license-plate">License Plate</FieldLabel>
            <FieldInput
              id="field-license-plate"
              value={form.licensePlate}
              onChange={(v) => updateField("licensePlate", v)}
              placeholder="e.g. KA01AB1234"
              testId="input-license-plate"
              hasError={!!errors.licensePlate}
              hint="Indian format: 2 letters, 2 digits, 1–3 letters, 1–4 digits"
              maxLength={13}
            />
            {errors.licensePlate && (
              <p className="text-xs text-red-500 mt-1" role="alert" data-testid="error-license-plate">{errors.licensePlate}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <FieldLabel required htmlFor="field-make">Make</FieldLabel>
              <Select value={form.make || undefined} onValueChange={(v) => updateField("make", v)}>
                <SelectTrigger className={triggerClass} data-testid="select-make" id="field-make" aria-label="Select vehicle manufacturer">
                  <SelectValue placeholder="Select manufacturer" />
                </SelectTrigger>
                <SelectContent data-testid="dropdown-make-options">
                  {MAKES.map((m) => (
                    <SelectItem key={m} value={m}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.make && <p className="text-xs text-red-500 mt-1" role="alert">{errors.make}</p>}
            </div>
            <div>
              <FieldLabel required htmlFor="field-model">Model</FieldLabel>
              <Select
                value={form.model || undefined}
                onValueChange={(v) => updateField("model", v)}
                disabled={!form.make}
              >
                <SelectTrigger className={triggerClass} data-testid="select-model" id="field-model" aria-label="Select vehicle model">
                  <SelectValue placeholder={form.make ? "Select model" : "Select make first"} />
                </SelectTrigger>
                <SelectContent data-testid="dropdown-model-options">
                  {availableModels.map((m) => (
                    <SelectItem key={m} value={m}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.model && <p className="text-xs text-red-500 mt-1" role="alert">{errors.model}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <FieldLabel required htmlFor="field-battery-capacity">Battery Capacity (kWh)</FieldLabel>
              <FieldInput
                id="field-battery-capacity"
                value={form.batteryCapacityKwh}
                onChange={(v) => updateField("batteryCapacityKwh", v)}
                placeholder="e.g. 40.5"
                type="number"
                testId="input-battery-capacity"
                hasError={!!errors.batteryCapacityKwh}
                hint={`Range: ${BATTERY_MIN}–${BATTERY_MAX} kWh`}
              />
              {errors.batteryCapacityKwh && (
                <p className="text-xs text-red-500 mt-1" role="alert">{errors.batteryCapacityKwh}</p>
              )}
            </div>
            <div>
              <FieldLabel required htmlFor="field-efficiency">Efficiency (km/kWh)</FieldLabel>
              <FieldInput
                id="field-efficiency"
                value={form.efficiencyKmPerKwh}
                onChange={(v) => updateField("efficiencyKmPerKwh", v)}
                placeholder="e.g. 7.5"
                type="number"
                testId="input-efficiency"
                hasError={!!errors.efficiencyKmPerKwh}
                hint={`Range: ${EFFICIENCY_MIN}–${EFFICIENCY_MAX} km/kWh`}
              />
              {errors.efficiencyKmPerKwh && (
                <p className="text-xs text-red-500 mt-1" role="alert">{errors.efficiencyKmPerKwh}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <FieldLabel required htmlFor="field-city">City</FieldLabel>
              <Select value={form.city || undefined} onValueChange={(v) => updateField("city", v)}>
                <SelectTrigger className={triggerClass} data-testid="select-city" id="field-city" aria-label="Select city">
                  <SelectValue placeholder="Select city" />
                </SelectTrigger>
                <SelectContent data-testid="dropdown-city-options">
                  {CITIES.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.city && <p className="text-xs text-red-500 mt-1" role="alert">{errors.city}</p>}
            </div>
            <div>
              <FieldLabel required htmlFor="field-zone">Zone</FieldLabel>
              <FieldInput
                id="field-zone"
                value={form.zone}
                onChange={(v) => updateField("zone", v)}
                placeholder="e.g. Koramangala South"
                testId="input-zone"
                hasError={!!errors.zone}
              />
              {errors.zone && <p className="text-xs text-red-500 mt-1" role="alert">{errors.zone}</p>}
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="field-type">Vehicle Type</FieldLabel>
            <Select value={form.type || undefined} onValueChange={(v) => updateField("type", v)}>
              <SelectTrigger className={triggerClass} data-testid="select-type" id="field-type" aria-label="Select vehicle type">
                <SelectValue placeholder="Select type (optional)" />
              </SelectTrigger>
              <SelectContent data-testid="dropdown-type-options">
                {VEHICLE_TYPES.map((t) => (
                  <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter className="px-6 py-4 border-t border-neutral-teal-800/50 flex-row gap-3 sm:justify-between">
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            data-testid="button-cancel-add"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={submitting}
            data-testid="button-submit-add-vehicle"
          >
            {submitting ? (
              <>
                <PhSpinner weight="bold" className="w-4 h-4 animate-spin" />
                Adding...
              </>
            ) : (
              "Add Vehicle"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
