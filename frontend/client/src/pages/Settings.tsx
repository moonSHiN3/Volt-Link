import { useState } from "react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { usePageEnter } from "@/hooks/usePageEnter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { Settings as SettingsIcon, Bell, Shield, Database } from "lucide-react";
import { Clock } from "@phosphor-icons/react";

type ReportTime = "morning" | "afternoon" | "evening";

const REPORT_TIME_OPTIONS: { id: ReportTime; label: string; time: string }[] = [
  { id: "morning", label: "Morning", time: "8:00 AM" },
  { id: "afternoon", label: "Afternoon", time: "1:00 PM" },
  { id: "evening", label: "Evening", time: "6:00 PM" },
];

export default function Settings() {
  useDocumentTitle("Settings");
  usePageEnter();
  const [reportTime, setReportTime] = useState<ReportTime>("morning");
  return (
    <div>
      <div className="page-container space-y-8">
        <div>
          <h1 className="text-heading-2xl font-heading" data-testid="text-settings-title">
            Settings
          </h1>
          <p className="text-base text-neutral-teal-300 mt-2 tracking-[0.02em]">
            Configure your VoltLink preferences
          </p>
        </div>

        <Card className="p-6 rounded-lg" data-testid="card-notification-settings">
          <div className="flex items-center gap-3.5 mb-5">
            <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center">
              <Bell className="w-4 h-4 text-muted-foreground" />
            </div>
            <div>
              <h3 className="text-base font-bold">Notifications</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Manage alert preferences</p>
            </div>
          </div>
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <Label className="text-sm">Low Battery Alerts</Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Notify when vehicle battery drops below 20%
                </p>
              </div>
              <Switch defaultChecked data-testid="switch-low-battery-alerts" />
            </div>
            <Separator />
            <div className="flex items-center justify-between gap-2">
              <div>
                <Label className="text-sm">Peak Pricing Alerts</Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Notify when grid enters peak pricing window
                </p>
              </div>
              <Switch defaultChecked data-testid="switch-peak-alerts" />
            </div>
            <Separator />
            <div className="flex items-center justify-between gap-2">
              <div>
                <Label className="text-sm">Charging Complete</Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Notify when a vehicle finishes charging
                </p>
              </div>
              <Switch data-testid="switch-charging-complete" />
            </div>
            <Separator />
            <div className="space-y-3">
              <div>
                <Label className="text-sm">Automatic Report Generation</Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Select time of the day for automatic report generation
                </p>
              </div>
              <div className="flex gap-2" role="radiogroup" aria-label="Report generation time">
                {REPORT_TIME_OPTIONS.map(opt => (
                  <button
                    key={opt.id}
                    role="radio"
                    aria-checked={reportTime === opt.id}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-heading font-medium transition-colors",
                      reportTime === opt.id
                        ? "border-eco-green-500/50 bg-eco-green-500/10 text-eco-green-500"
                        : "border-border bg-muted/20 text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                    )}
                    onClick={() => setReportTime(opt.id)}
                    data-testid={`radio-report-time-${opt.id}`}
                  >
                    <Clock className="w-4 h-4" weight="duotone" />
                    <span>{opt.label}</span>
                    <span className="text-xs opacity-70">({opt.time})</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-lg" data-testid="card-fleet-settings">
          <div className="flex items-center gap-3.5 mb-5">
            <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center">
              <Database className="w-4 h-4 text-muted-foreground" />
            </div>
            <div>
              <h3 className="text-base font-bold">Fleet Configuration</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Manage fleet parameters</p>
            </div>
          </div>
          <div className="space-y-5">
            <div className="space-y-2">
              <Label className="text-sm">Fleet ID</Label>
              <Input value="FLEET001" readOnly className="font-display text-xs rounded-md" data-testid="input-fleet-id" />
            </div>
            <div className="space-y-2">
              <Label className="text-sm">Low Battery Threshold (%)</Label>
              <Input type="number" defaultValue={20} className="font-display text-xs rounded-md" data-testid="input-battery-threshold" />
            </div>
            <div className="space-y-2">
              <Label className="text-sm">Cost Optimization Mode</Label>
              <p className="text-xs text-muted-foreground">
                Automatically shift charging to off-peak hours when possible
              </p>
              <Switch defaultChecked data-testid="switch-cost-optimization" />
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-lg" data-testid="card-api-settings">
          <div className="flex items-center gap-3.5 mb-5">
            <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center">
              <Shield className="w-4 h-4 text-muted-foreground" />
            </div>
            <div>
              <h3 className="text-base font-bold">API & Security</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Integration settings</p>
            </div>
          </div>
          <div className="space-y-5">
            <div className="space-y-2">
              <Label className="text-sm">API Endpoint</Label>
              <Input
                value="https://api.voltlink.io/v1"
                readOnly
                className="font-display text-xs rounded-md"
                data-testid="input-api-endpoint"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <Label className="text-sm">Use Mock Data</Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Toggle between mock and live API data
                </p>
              </div>
              <Switch defaultChecked data-testid="switch-mock-data" />
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
