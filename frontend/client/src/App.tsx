import { Switch, Route, useLocation } from "wouter";
import { useEffect, useRef } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { RoleProvider, useRole, type Role } from "@/providers/RoleProvider";
import { useGlobalCardHover } from "@/hooks/useCardHoverGsap";
import NotFound from "@/pages/not-found";
// Fleet Manager Pages
import FleetStatus from "@/pages/FleetStatus";
import Fleet from "@/pages/Fleet";
import VehicleDetail from "@/pages/VehicleDetail";
import Drivers from "@/pages/Drivers";

import Charging from "@/pages/Charging";
import Analytics from "@/pages/Analytics";
import Alerts from "@/pages/Alerts";
import Settings from "@/pages/Settings";
import FleetLogs from "@/pages/FleetLogs";
import FleetCreditsDashboard from "@/pages/credits/FleetCreditsDashboard";
// DISCOM Manager Pages
import DiscomDashboard from "@/pages/discom/DiscomDashboard";
import DiscomPowerGeneration from "@/pages/discom/DiscomPowerGeneration";
import DiscomDemand from "@/pages/discom/DiscomDemand";
import DiscomRates from "@/pages/discom/DiscomRates";
import DiscomCredits from "@/pages/discom/DiscomCredits";
import AssetControl from "@/pages/discom/AssetControl";
// CPO Pages
import CPODashboard from "@/pages/cpo/CPODashboard";
import CPOStations from "@/pages/cpo/CPOStations";
import StationDetail from "@/pages/cpo/StationDetail";
import StationPerformance from "@/pages/cpo/StationPerformance";
import RevenueUtilization from "@/pages/cpo/RevenueUtilization";
import PricingManagement from "@/pages/cpo/PricingManagement";
import Bookings from "@/pages/cpo/Bookings";

import { Button } from "@/components/ui/button";
import { Bell, Zap } from "lucide-react";

function Router() {
  const { role } = useRole();
  const [, navigate] = useLocation();
  const previousRole = useRef<Role>(role);

  useEffect(() => {
    if (previousRole.current !== role) {
      navigate("/");
    }
    previousRole.current = role;
  }, [role, navigate]);

  if (role === "CPO") {
    return (
      <Switch>
        <Route path="/stations/:stationId" component={StationDetail} />
        <Route path="/stations" component={CPOStations} />
        <Route path="/performance" component={StationPerformance} />
        <Route path="/revenue" component={RevenueUtilization} />
        <Route path="/bookings" component={Bookings} />
        <Route path="/pricing" component={PricingManagement} />
        <Route path="/" component={CPODashboard} />
        <Route path="/settings" component={Settings} />
        <Route component={NotFound} />
      </Switch>
    );
  }

  if (role === "DISCOM_MANAGER") {
    return (
      <Switch>
        <Route path="/" component={DiscomDashboard} />
        <Route path="/discom/power" component={DiscomPowerGeneration} />
        <Route path="/discom/demand" component={DiscomDemand} />
        <Route path="/discom/rates" component={DiscomRates} />
        <Route path="/discom/credits" component={DiscomCredits} />
        <Route path="/discom/assets" component={AssetControl} />
        <Route path="/settings" component={Settings} />
        <Route component={NotFound} />
      </Switch>
    );
  }

  // Default to FLEET_MANAGER
  return (
    <Switch>
      <Route path="/" component={FleetStatus} />
      <Route path="/fleet/logs" component={FleetLogs} />
      <Route path="/fleet/:vehicleId" component={VehicleDetail} />
      <Route path="/fleet" component={Fleet} />
      <Route path="/drivers" component={Drivers} />
      <Route path="/charging" component={Charging} />
      <Route path="/credits" component={FleetCreditsDashboard} />
      <Route path="/analytics" component={Analytics} />
      <Route path="/alerts" component={Alerts} />
      <Route path="/settings" component={Settings} />
      <Route component={NotFound} />
    </Switch>
  );
}
function ScrollToTop() {
  const [location] = useLocation();
  useEffect(() => {
    const el = document.getElementById("main-scroll-area");
    if (el) el.scrollTop = 0;
  }, [location]);
  return null;
}

const sidebarStyle = {
  "--sidebar-width": "14rem",
  "--sidebar-width-icon": "4.5rem",
};

function App() {
  useGlobalCardHover();

  return (
    <ThemeProvider defaultTheme="dark">
      <QueryClientProvider client={queryClient}>
        <RoleProvider>
          <TooltipProvider>
            <SidebarProvider style={sidebarStyle as React.CSSProperties}>
              <div className="flex h-screen w-full">
                <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-[200] focus:top-2 focus:left-2 focus:px-4 focus:py-2 focus:bg-eco-green-500 focus:text-neutral-teal-950 focus:rounded-md focus:font-semibold focus:text-sm">
                  Skip to main content
                </a>
                <AppSidebar />
                <div id="main-scroll-area" className="flex flex-col flex-1 min-w-0 overflow-y-auto" role="region" aria-label="Main content area">
                  <header className="page-header flex items-center justify-between gap-2 px-6 py-3" role="banner">
                    <div className="flex items-center gap-3">
                      <SidebarTrigger data-testid="button-sidebar-toggle" aria-label="Toggle sidebar navigation" />
                      <div className="hidden sm:flex items-center gap-2 text-muted-foreground" aria-hidden="true">
                        <Zap className="w-3 h-3 text-eco-green-500" />
                        <span className="text-micro font-medium uppercase tracking-[0.2em]">
                          Grid-Aware Intelligence
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Button variant="ghost" size="icon" className="relative rounded-xl" data-testid="button-notifications" aria-label="Notifications">
                        <Bell className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
                        <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" aria-label="New notifications available" />
                      </Button>
                    </div>
                  </header>
                  <ScrollToTop />
                  <main id="main-content" className="flex-1" role="main">
                    <Router />
                  </main>
                </div>
              </div>
            </SidebarProvider>
            <Toaster />
          </TooltipProvider>
        </RoleProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
