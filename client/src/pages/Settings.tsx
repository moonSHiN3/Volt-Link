import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useTheme } from "@/providers/ThemeProvider";
import { Settings as SettingsIcon, Palette, Bell, Shield, Database } from "lucide-react";

export default function Settings() {
  useDocumentTitle("Settings");
  const { actualTheme } = useTheme();

  return (
    <ScrollArea className="h-full">
      <div className="p-8 space-y-8 max-w-[900px] mx-auto">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight" data-testid="text-settings-title">
            Settings
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            Configure your VoltLink preferences
          </p>
        </div>

        <Card className="p-6 rounded-xl" data-testid="card-appearance-settings">
          <div className="flex items-center gap-3.5 mb-5">
            <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center">
              <Palette className="w-4 h-4 text-muted-foreground" />
            </div>
            <div>
              <h3 className="text-base font-semibold">Appearance</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Customize the look and feel</p>
            </div>
          </div>
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <Label className="text-sm">Theme</Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Current: {actualTheme === "dark" ? "Dark" : "Light"} mode
                </p>
              </div>
              <ThemeToggle />
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-xl" data-testid="card-notification-settings">
          <div className="flex items-center gap-3.5 mb-5">
            <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center">
              <Bell className="w-4 h-4 text-muted-foreground" />
            </div>
            <div>
              <h3 className="text-base font-semibold">Notifications</h3>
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
          </div>
        </Card>

        <Card className="p-6 rounded-xl" data-testid="card-fleet-settings">
          <div className="flex items-center gap-3.5 mb-5">
            <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center">
              <Database className="w-4 h-4 text-muted-foreground" />
            </div>
            <div>
              <h3 className="text-base font-semibold">Fleet Configuration</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Manage fleet parameters</p>
            </div>
          </div>
          <div className="space-y-5">
            <div className="space-y-2">
              <Label className="text-sm">Fleet ID</Label>
              <Input value="FLEET001" readOnly className="font-mono text-xs rounded-xl" data-testid="input-fleet-id" />
            </div>
            <div className="space-y-2">
              <Label className="text-sm">Low Battery Threshold (%)</Label>
              <Input type="number" defaultValue={20} className="font-mono text-xs rounded-xl" data-testid="input-battery-threshold" />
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

        <Card className="p-6 rounded-xl" data-testid="card-api-settings">
          <div className="flex items-center gap-3.5 mb-5">
            <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center">
              <Shield className="w-4 h-4 text-muted-foreground" />
            </div>
            <div>
              <h3 className="text-base font-semibold">API & Security</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Integration settings</p>
            </div>
          </div>
          <div className="space-y-5">
            <div className="space-y-2">
              <Label className="text-sm">API Endpoint</Label>
              <Input
                value="https://api.voltlink.io/v1"
                readOnly
                className="font-mono text-xs rounded-xl"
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
    </ScrollArea>
  );
}
