import {
  LayoutDashboard,
  Car,
  Zap,
  BarChart3,
  Bell,
  Settings,
  MapPin,
  BatteryCharging,
  Users,
  FileText,
} from "lucide-react";
import { Sliders as PhSliders } from "@phosphor-icons/react";
import { useLocation, Link } from "wouter";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronUp } from "lucide-react";
import { useRole } from "@/providers/RoleProvider";

const mainNav = [
  { title: "Fleet Status", url: "/", icon: LayoutDashboard },
  { title: "Vehicle Management", url: "/fleet", icon: Car },
  { title: "Fleet Logs", url: "/fleet/logs", icon: FileText },
  { title: "Drivers", url: "/drivers", icon: Users },
  { title: "Stations", url: "/stations", icon: MapPin },
  { title: "Charging", url: "/charging", icon: BatteryCharging },
];

const insightNav = [
  { title: "Analytics", url: "/analytics", icon: BarChart3 },
  { title: "Alerts", url: "/alerts", icon: Bell },
];

const settingsNav = [
  { title: "Settings", url: "/settings", icon: Settings },
];

const discomMainNav = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Power Generation", url: "/discom/power", icon: Zap },
  { title: "Demand & Load", url: "/discom/demand", icon: BarChart3 },
];

const discomInsightNav = [
  { title: "Rate Config", url: "/discom/rates", icon: PhSliders },
  { title: "Credits", url: "/discom/credits", icon: BatteryCharging },
];

const cpoMainNav = [
  { title: "Stations", url: "/", icon: MapPin },
];

const cpoInsightNav = [
  { title: "Performance", url: "/performance", icon: BarChart3 },
  { title: "Revenue", url: "/revenue", icon: Zap },
];

export function AppSidebar() {
  const [location, navigate] = useLocation();
  const { role, setRole } = useRole();

  const currentMainNav = role === "DISCOM_MANAGER" ? discomMainNav : role === "CPO" ? cpoMainNav : mainNav;
  const currentInsightNav = role === "DISCOM_MANAGER" ? discomInsightNav : role === "CPO" ? cpoInsightNav : insightNav;

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="p-5 group-data-[collapsible=icon]:p-2">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 shrink-0 rounded-lg bg-eco-green-500">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <div className="flex flex-col overflow-hidden transition-all group-data-[collapsible=icon]:w-0 group-data-[collapsible=icon]:opacity-0">
            <span className="text-sm font-bold tracking-wider uppercase whitespace-nowrap" data-testid="text-brand-name">
              VoltLink
            </span>
            <span className="text-[10px] text-muted-foreground tracking-[0.2em] uppercase whitespace-nowrap">
              Intelligence
            </span>
          </div>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Navigation
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {currentMainNav.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={location === item.url}
                  >
                    <Link href={item.url} data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, "-")}`}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        {currentInsightNav.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel className="text-[10px] uppercase tracking-widest text-muted-foreground">
              Insights
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {currentInsightNav.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={location === item.url}
                    >
                      <Link href={item.url} data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, "-")}`}>
                        <item.icon className="w-4 h-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {settingsNav.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={location === item.url}
                  >
                    <Link href={item.url} data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, "-")}`}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-3 group-data-[collapsible=icon]:p-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div className="flex items-center gap-3 cursor-pointer hover:bg-muted/50 p-2 rounded-md transition-colors w-full">
              <div className="w-9 h-9 shrink-0 rounded-lg bg-muted flex items-center justify-center">
                <span className="text-xs font-semibold text-muted-foreground">
                  {role === "CPO" ? "CPO" : role === "DISCOM_MANAGER" ? "DM" : "FM"}
                </span>
              </div>
              <div className="flex flex-1 flex-col overflow-hidden transition-all group-data-[collapsible=icon]:w-0 group-data-[collapsible=icon]:opacity-0">
                <span className="text-xs font-medium whitespace-nowrap">
                  {role === "CPO" ? "CPO" : role === "DISCOM_MANAGER" ? "DISCOM Manager" : "Fleet Manager"}
                </span>
                <span className="text-[10px] text-muted-foreground font-display whitespace-nowrap">
                  {role === "CPO" ? "CPO001" : role === "DISCOM_MANAGER" ? "DISCOM001" : "FLEET001"}
                </span>
              </div>
              <ChevronUp className="w-4 h-4 text-muted-foreground ml-auto group-data-[collapsible=icon]:hidden" />
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-[200px]">
            <DropdownMenuItem
              onClick={() => {
                setRole("FLEET_MANAGER");
                navigate("/");
              }}
            >
              Fleet Manager
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                setRole("DISCOM_MANAGER");
                navigate("/");
              }}
            >
              DISCOM Manager
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                setRole("CPO");
                navigate("/");
              }}
            >
              CPO
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
