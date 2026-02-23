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
      <div className="p-6 space-y-6 max-w-[800px] mx-auto">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-settings-title">
            Settings
          </h1>
          <p className="text-sm text-muted-foreground">
            Configure your VoltLink preferences
          </p>
        </div>

        <Card className="p-5" data-testid="card-appearance-settings">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center">
              <Palette className="w-4 h-4 text-muted-foreground" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">Appearance</h3>
              <p className="text-[11px] text-muted-foreground">Customize the look and feel</p>
            </div>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-1">
              <div>
                <Label className="text-xs">Theme</Label>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  Current: {actualTheme === "dark" ? "Dark" : "Light"} mode
                </p>
              </div>
              <ThemeToggle />
            </div>
          </div>
        </Card>

        <Card className="p-5" data-testid="card-notification-settings">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center">
              <Bell className="w-4 h-4 text-muted-foreground" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">Notifications</h3>
              <p className="text-[11px] text-muted-foreground">Manage alert preferences</p>
            </div>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-1">
              <div>
                <Label className="text-xs">Low Battery Alerts</Label>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  Notify when vehicle battery drops below 20%
                </p>
              </div>
              <Switch defaultChecked data-testid="switch-low-battery-alerts" />
            </div>
            <Separator />
            <div className="flex items-center justify-between gap-1">
              <div>
                <Label className="text-xs">Peak Pricing Alerts</Label>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  Notify when grid enters peak pricing window
                </p>
              </div>
              <Switch defaultChecked data-testid="switch-peak-alerts" />
            </div>
            <Separator />
            <div className="flex items-center justify-between gap-1">
              <div>
                <Label className="text-xs">Charging Complete</Label>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  Notify when a vehicle finishes charging
                </p>
              </div>
              <Switch data-testid="switch-charging-complete" />
            </div>
          </div>
        </Card>

        <Card className="p-5" data-testid="card-fleet-settings">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center">
              <Database className="w-4 h-4 text-muted-foreground" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">Fleet Configuration</h3>
              <p className="text-[11px] text-muted-foreground">Manage fleet parameters</p>
            </div>
          </div>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Fleet ID</Label>
              <Input value="FLEET001" readOnly className="font-mono text-xs" data-testid="input-fleet-id" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Low Battery Threshold (%)</Label>
              <Input type="number" defaultValue={20} className="font-mono text-xs" data-testid="input-battery-threshold" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Cost Optimization Mode</Label>
              <p className="text-[10px] text-muted-foreground">
                Automatically shift charging to off-peak hours when possible
              </p>
              <Switch defaultChecked data-testid="switch-cost-optimization" />
            </div>
          </div>
        </Card>

        <Card className="p-5" data-testid="card-api-settings">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center">
              <Shield className="w-4 h-4 text-muted-foreground" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">API & Security</h3>
              <p className="text-[11px] text-muted-foreground">Integration settings</p>
            </div>
          </div>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs">API Endpoint</Label>
              <Input
                value="https://api.voltlink.io/v1"
                readOnly
                className="font-mono text-xs"
                data-testid="input-api-endpoint"
              />
            </div>
            <div className="flex items-center justify-between gap-1">
              <div>
                <Label className="text-xs">Use Mock Data</Label>
                <p className="text-[10px] text-muted-foreground mt-0.5">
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
