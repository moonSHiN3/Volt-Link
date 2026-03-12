import { useState } from "react";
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
import { Car as PhCar, SpinnerGap as PhSpinner } from "@phosphor-icons/react";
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

interface AddVehicleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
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
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  type?: string;
  testId: string;
  ariaLabel?: string;
}) {
  return (
    <input
      id={id}
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={fieldClass}
      data-testid={testId}
      aria-label={ariaLabel}
    />
  );
}

export function AddVehicleModal({ open, onOpenChange }: AddVehicleModalProps) {
  const [form, setForm] = useState<AddVehicleForm>(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof AddVehicleForm, string>>>({});
  const { toast } = useToast();

  const updateField = (field: keyof AddVehicleForm, value: string) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "make") {
        next.model = "";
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
    if (!form.licensePlate.trim()) errs.licensePlate = "Required";
    if (!form.make) errs.make = "Required";
    if (!form.model) errs.model = "Required";
    if (!form.batteryCapacityKwh || Number(form.batteryCapacityKwh) <= 0)
      errs.batteryCapacityKwh = "Must be greater than 0";
    if (!form.efficiencyKmPerKwh || Number(form.efficiencyKmPerKwh) <= 0)
      errs.efficiencyKmPerKwh = "Must be greater than 0";
    if (!form.city) errs.city = "Required";
    if (!form.zone.trim()) errs.zone = "Required";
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
      toast({ title: "Failed to add vehicle", description: err.message, variant: "destructive" });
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

        <div className="px-6 py-5 space-y-4 max-h-[60vh] overflow-y-auto">
          <div>
            <FieldLabel required htmlFor="field-license-plate">License Plate</FieldLabel>
            <FieldInput
              id="field-license-plate"
              value={form.licensePlate}
              onChange={(v) => updateField("licensePlate", v)}
              placeholder="e.g. KA01AB1234"
              testId="input-license-plate"
            />
            {errors.licensePlate && (
              <p className="text-xs text-red-400 mt-1" role="alert">{errors.licensePlate}</p>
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
              {errors.make && <p className="text-xs text-red-400 mt-1" role="alert">{errors.make}</p>}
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
              {errors.model && <p className="text-xs text-red-400 mt-1" role="alert">{errors.model}</p>}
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
              />
              {errors.batteryCapacityKwh && (
                <p className="text-xs text-red-400 mt-1" role="alert">{errors.batteryCapacityKwh}</p>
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
              />
              {errors.efficiencyKmPerKwh && (
                <p className="text-xs text-red-400 mt-1" role="alert">{errors.efficiencyKmPerKwh}</p>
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
              {errors.city && <p className="text-xs text-red-400 mt-1" role="alert">{errors.city}</p>}
            </div>
            <div>
              <FieldLabel required htmlFor="field-zone">Zone</FieldLabel>
              <FieldInput
                id="field-zone"
                value={form.zone}
                onChange={(v) => updateField("zone", v)}
                placeholder="e.g. Koramangala South"
                testId="input-zone"
              />
              {errors.zone && <p className="text-xs text-red-400 mt-1" role="alert">{errors.zone}</p>}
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
