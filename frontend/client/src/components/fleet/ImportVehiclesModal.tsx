import { useState, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  UploadSimple as PhUpload,
  FileText as PhFileText,
  CheckCircle as PhCheckCircle,
  WarningCircle as PhWarning,
  SpinnerGap as PhSpinner,
  DownloadSimple as PhDownload,
  X as PhX,
  Trash as PhTrash,
  Car as PhCar,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ParsedVehicle {
  licensePlate: string;
  make: string;
  model: string;
  batteryCapacityKwh: number;
  efficiencyKmPerKwh: number;
  city: string;
  zone: string;
  type: string;
}

interface ParseResult {
  valid: ParsedVehicle[];
  errors: { row: number; message: string }[];
}

const REQUIRED_HEADERS = [
  "license_plate",
  "make",
  "model",
  "battery_capacity_kwh",
  "efficiency_km_per_kwh",
  "city",
  "zone",
];

const CSV_TEMPLATE = `license_plate,make,model,battery_capacity_kwh,efficiency_km_per_kwh,city,zone,type
KA01AB1234,Tata,Nexon EV Max,40.5,7.5,Bangalore,Koramangala South,standard
DL02CD5678,Hyundai,Ioniq 5,60.0,6.8,Delhi,Dwarka Sec 21,long-range`;

function parseCSV(text: string): ParseResult {
  const lines = text.trim().split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) {
    return { valid: [], errors: [{ row: 0, message: "CSV must have a header row and at least one data row." }] };
  }

  const headerLine = lines[0].toLowerCase().replace(/\r/g, "");
  const headers = headerLine.split(",").map((h) => h.trim());

  const missing = REQUIRED_HEADERS.filter((h) => !headers.includes(h));
  if (missing.length > 0) {
    return { valid: [], errors: [{ row: 0, message: `Missing required columns: ${missing.join(", ")}` }] };
  }

  const valid: ParsedVehicle[] = [];
  const errors: { row: number; message: string }[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].replace(/\r/g, "").split(",").map((c) => c.trim());
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = cols[idx] || "";
    });

    const rowErrors: string[] = [];
    if (!row.license_plate) rowErrors.push("license_plate is empty");
    if (!row.make) rowErrors.push("make is empty");
    if (!row.model) rowErrors.push("model is empty");
    if (!row.city) rowErrors.push("city is empty");
    if (!row.zone) rowErrors.push("zone is empty");

    const battery = Number(row.battery_capacity_kwh);
    if (!battery || battery <= 0) rowErrors.push("battery_capacity_kwh must be > 0");

    const efficiency = Number(row.efficiency_km_per_kwh);
    if (!efficiency || efficiency <= 0) rowErrors.push("efficiency_km_per_kwh must be > 0");

    if (rowErrors.length > 0) {
      errors.push({ row: i + 1, message: rowErrors.join("; ") });
    } else {
      valid.push({
        licensePlate: row.license_plate,
        make: row.make,
        model: row.model,
        batteryCapacityKwh: battery,
        efficiencyKmPerKwh: efficiency,
        city: row.city,
        zone: row.zone,
        type: row.type || "standard",
      });
    }
  }

  return { valid, errors };
}

interface ImportVehiclesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function isValidCSVFile(f: File): boolean {
  return f.name.toLowerCase().endsWith(".csv") || f.type === "text/csv";
}

function getFileExtension(name: string): string {
  const parts = name.split(".");
  return parts.length > 1 ? `.${parts[parts.length - 1]}` : "unknown";
}

export function ImportVehiclesModal({ open, onOpenChange }: ImportVehiclesModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [importResult, setImportResult] = useState<{ success: number; failed: number } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileSelect = async (selectedFile: File) => {
    setFileError(null);
    if (!isValidCSVFile(selectedFile)) {
      const ext = getFileExtension(selectedFile.name);
      setFileError(`Invalid file type (${ext}). Only .csv files are supported.`);
      setFile(null);
      setParseResult(null);
      return;
    }
    setFile(selectedFile);
    setImportResult(null);
    const text = await selectedFile.text();
    const result = parseCSV(text);
    setParseResult(result);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      handleFileSelect(droppedFile);
    }
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([CSV_TEMPLATE], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vehicle_import_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async () => {
    if (!parseResult || parseResult.valid.length === 0) return;
    setSubmitting(true);
    let success = 0;
    let failed = 0;

    for (const v of parseResult.valid) {
      try {
        await apiRequest("POST", "/api/v1/vehicles", {
          fleet_id: "FLEET001",
          license_plate: v.licensePlate,
          make: v.make,
          model: v.model,
          battery_capacity_kwh: v.batteryCapacityKwh,
          efficiency_km_per_kwh: v.efficiencyKmPerKwh,
          current_soc: 100,
          status: "active",
          is_available: true,
          type: v.type,
          city: v.city,
          zone: v.zone,
          latitude: 0,
          longitude: 0,
        });
        success++;
      } catch {
        failed++;
      }
    }

    setSubmitting(false);
    queryClient.invalidateQueries({ queryKey: ["/api/v1/fleets"] });

    const totalImported = success;
    const totalFailed = failed;

    handleOpenChange(false);

    toast({
      variant: totalFailed > 0 && totalImported === 0 ? "destructive" : "success",
      title: (
        <span className="flex items-center gap-2 text-eco-green-400 font-semibold">
          <PhCheckCircle weight="duotone" className="w-5 h-5" />
          {totalImported} imported
        </span>
      ),
      description: totalFailed > 0
        ? `${totalFailed} vehicle${totalFailed !== 1 ? "s" : ""} failed to import.`
        : `${totalImported} vehicle${totalImported !== 1 ? "s" : ""} added to your fleet.`,
    });
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setFile(null);
      setParseResult(null);
      setImportResult(null);
      setFileError(null);
      setIsDragOver(false);
    }
    onOpenChange(nextOpen);
  };

  const handleClearFile = () => {
    setFile(null);
    setParseResult(null);
    setImportResult(null);
    setFileError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[680px] p-0 gap-0" data-testid="modal-import-vehicles">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-neutral-teal-800/50">
          <PhCar weight="duotone" className="w-8 h-8 text-muted-foreground mb-3" />
          <DialogTitle className="text-base font-semibold font-heading">
            Import Vehicles
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground mt-2">
            Bulk import vehicles from a CSV file.
          </DialogDescription>
        </DialogHeader>

        <div className="px-6 py-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              Required columns: license_plate, make, model, battery_capacity_kwh, efficiency_km_per_kwh, city, zone
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDownloadTemplate}
              className="text-eco-green-500 hover:text-eco-green-400 gap-1.5 h-8"
              data-testid="button-download-template"
            >
              <PhDownload weight="regular" className="w-4 h-4" />
              Template
            </Button>
          </div>

          {!file ? (
            <div>
              <div
                className={cn(
                  "border-2 border-dashed rounded-xl p-8",
                  "flex flex-col items-center justify-center gap-3 cursor-pointer transition-colors",
                  fileError
                    ? "border-red-400/60 bg-red-400/5"
                    : isDragOver
                      ? "border-eco-green-500/60 bg-eco-green-500/5"
                      : "border-neutral-teal-700 hover:border-eco-green-500/50 hover:bg-eco-green-500/5"
                )}
                onClick={() => { setFileError(null); fileInputRef.current?.click(); }}
                onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={handleDrop}
                data-testid="dropzone-csv"
              >
                {fileError ? (
                  <PhWarning weight="duotone" className="w-8 h-8 text-red-400" />
                ) : (
                  <PhUpload weight="regular" className="w-8 h-8 text-muted-foreground" />
                )}
                <p className="text-sm text-muted-foreground text-center">
                  Drop your CSV file here, or <span className="text-eco-green-500 font-medium">browse</span>
                </p>
                <p className="text-xs text-muted-foreground/60">Only .csv files are supported</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileSelect(f);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                data-testid="input-csv-file"
              />
              </div>
              {fileError && (
                <div className="flex items-center gap-2 mt-3 px-1" data-testid="file-error">
                  <PhWarning weight="duotone" className="w-4 h-4 text-red-400 shrink-0" />
                  <p className="text-sm text-red-400">{fileError}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-neutral-teal-900/50 border border-neutral-teal-800/50">
                <div className="flex items-center gap-2.5">
                  <PhFileText weight="duotone" className="w-5 h-5 text-eco-green-500" />
                  <div>
                    <p className="text-sm font-medium truncate max-w-[280px]">{file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleClearFile}
                  className="p-1 rounded hover:bg-neutral-teal-800 transition-colors"
                  data-testid="button-clear-file"
                >
                  <PhTrash weight="duotone" className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>

              {parseResult && (
                <div className="space-y-2">
                  {parseResult.valid.length > 0 && (
                    <div className="flex items-center gap-2 text-sm">
                      <PhCheckCircle weight="duotone" className="w-4 h-4 text-eco-green-500" />
                      <span className="text-eco-green-400">
                        {parseResult.valid.length} vehicle{parseResult.valid.length !== 1 ? "s" : ""} ready to import
                      </span>
                    </div>
                  )}
                  {parseResult.errors.length > 0 && (
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm">
                        <PhWarning weight="duotone" className="w-4 h-4 text-red-400" />
                        <span className="text-red-400">
                          {parseResult.errors.length} row{parseResult.errors.length !== 1 ? "s" : ""} with errors
                        </span>
                      </div>
                      <div className="max-h-24 overflow-y-auto rounded-md bg-neutral-teal-950/50 border border-neutral-teal-800/30 p-2.5">
                        {parseResult.errors.map((err, i) => (
                          <p key={i} className="text-xs text-red-400/80 leading-relaxed">
                            Row {err.row}: {err.message}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}

                  {parseResult.valid.length > 0 && (
                    <div className="rounded-lg border border-neutral-teal-800/30 overflow-hidden">
                      <div className="max-h-[180px] overflow-y-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="border-b border-neutral-teal-800/30 bg-neutral-teal-900/30">
                              <th className="px-3 py-2 text-left font-semibold text-muted-foreground">Plate</th>
                              <th className="px-3 py-2 text-left font-semibold text-muted-foreground">Make</th>
                              <th className="px-3 py-2 text-left font-semibold text-muted-foreground">Model</th>
                              <th className="px-3 py-2 text-left font-semibold text-muted-foreground">City</th>
                              <th className="px-3 py-2 text-left font-semibold text-muted-foreground">Zone</th>
                            </tr>
                          </thead>
                          <tbody>
                            {parseResult.valid.map((v, i) => (
                              <tr key={i} className="border-b border-neutral-teal-800/20 last:border-0">
                                <td className="px-3 py-1.5 font-display">{v.licensePlate}</td>
                                <td className="px-3 py-1.5">{v.make}</td>
                                <td className="px-3 py-1.5">{v.model}</td>
                                <td className="px-3 py-1.5">{v.city}</td>
                                <td className="px-3 py-1.5">{v.zone}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {importResult && (
                <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-eco-green-500/10 border border-eco-green-500/20">
                  <PhCheckCircle weight="duotone" className="w-5 h-5 text-eco-green-500" />
                  <span className="text-sm text-eco-green-400">
                    {importResult.success} imported
                    {importResult.failed > 0 && `, ${importResult.failed} failed`}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="px-6 py-4 border-t border-neutral-teal-800/50 flex-row gap-3 sm:justify-between">
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            data-testid="button-cancel-import"
          >
            {importResult ? "Close" : "Cancel"}
          </Button>
          {!importResult && (
            <Button
              onClick={handleImport}
              disabled={submitting || !parseResult || parseResult.valid.length === 0}
              data-testid="button-submit-import"
            >
              {submitting ? (
                <>
                  <PhSpinner weight="bold" className="w-4 h-4 animate-spin" />
                  Importing...
                </>
              ) : (
                <>
                  Import {parseResult?.valid.length || 0} Vehicle{(parseResult?.valid.length || 0) !== 1 ? "s" : ""}
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
