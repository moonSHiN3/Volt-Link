import {
  Gauge,
  SquaresFour,
  Car,
  Lightning,
  ChartBar,
  Bell,
  Gear,
  MapPin,
  BatteryCharging,
  Users,
  FileText,
  Sliders,
  CurrencyCircleDollar,
  CaretUp,
} from "@phosphor-icons/react";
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
import { useRole } from "@/providers/RoleProvider";

const mainNav = [
  { title: "Fleet Status", url: "/", icon: Gauge },
  { title: "Vehicle Management", url: "/fleet", icon: Car },
  { title: "Fleet Logs", url: "/fleet/logs", icon: FileText },
  { title: "Drivers", url: "/drivers", icon: Users },
];

const insightNav = [
  { title: "Analytics", url: "/analytics", icon: ChartBar },
  { title: "Charging", url: "/charging", icon: BatteryCharging },
  { title: "Alerts", url: "/alerts", icon: Bell },
];

const settingsNav = [
  { title: "Settings", url: "/settings", icon: Gear },
];

const discomMainNav = [
  { title: "Dashboard", url: "/", icon: SquaresFour },
  { title: "Power Generation", url: "/discom/power", icon: Lightning },
  { title: "Demand & Load", url: "/discom/demand", icon: ChartBar },
];

const discomInsightNav = [
  { title: "Rate Config", url: "/discom/rates", icon: Sliders },
  { title: "Credits", url: "/discom/credits", icon: CurrencyCircleDollar },
];

const cpoMainNav = [
  { title: "Charging Station Status", url: "/", icon: SquaresFour },
  { title: "Stations", url: "/stations", icon: MapPin },
];

const cpoInsightNav = [
  { title: "Performance", url: "/performance", icon: ChartBar },
  { title: "Revenue", url: "/revenue", icon: Lightning },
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
          <img src="/VoltLink_Logo_Horizontal_1772529749206.png" alt="VoltLink" className="h-8 shrink-0 object-contain" data-testid="text-brand-name" />
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-micro uppercase tracking-widest text-muted-foreground">
            Navigation
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {currentMainNav.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={location === item.url}
                    tooltip={item.title}
                  >
                    <Link href={item.url} data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, "-")}`}>
                      <item.icon className="w-4 h-4" weight="duotone" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        {currentInsightNav.length > 0 && (
          <>
          <div className="sidebar-nav-separator mx-4 border-t border-[rgba(0,0,0,0.08)] dark:border-[#243038] transition-all duration-200 group-data-[collapsible=icon]:mx-2 group-data-[collapsible=icon]:opacity-40" />
          <SidebarGroup>
            <SidebarGroupLabel className="text-micro uppercase tracking-widest text-muted-foreground">
              Insights
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {currentInsightNav.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={location === item.url}
                      tooltip={item.title}
                    >
                      <Link href={item.url} data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, "-")}`}>
                        <item.icon className="w-4 h-4" weight="duotone" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          </>
        )}
        <div className="sidebar-nav-separator mx-4 border-t border-[rgba(0,0,0,0.08)] dark:border-[#243038] transition-all duration-200 group-data-[collapsible=icon]:mx-2 group-data-[collapsible=icon]:opacity-40" />
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {settingsNav.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={location === item.url}
                    tooltip={item.title}
                  >
                    <Link href={item.url} data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, "-")}`}>
                      <item.icon className="w-4 h-4" weight="duotone" />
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
                <span className="text-micro text-muted-foreground font-display whitespace-nowrap">
                  {role === "CPO" ? "CPO001" : role === "DISCOM_MANAGER" ? "DISCOM001" : "FLEET001"}
                </span>
              </div>
              <CaretUp className="w-4 h-4 text-muted-foreground ml-auto group-data-[collapsible=icon]:hidden" weight="duotone" />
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
