import {
  Gauge,
  SquaresFour,
  Car,
  Lightning,
  ChartBar,
  Brain,
  Bell,
  Gear,
  MapPin,
  BatteryCharging,
  Users,
  FileText,
  Sliders,
  CoinVertical,
  Wallet,
  CurrencyInr,
  CurrencyCircleDollar,
  CaretUp,
  Coins,
  CalendarCheck,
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
  { title: "Energy Credits", url: "/credits", icon: Coins },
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
  { title: "AI Forecasting", url: "/discom/demand", icon: Brain },
  { title: "Asset Control", url: "/discom/assets", icon: Gauge },
  { title: "Rate Configuration", url: "/discom/rates", icon: CoinVertical },
];

const discomInsightNav = [
  { title: "Power Generation", url: "/discom/power", icon: Lightning },
  { title: "Credits", url: "/discom/credits", icon: CurrencyCircleDollar },
];

const cpoMainNav = [
  { title: "Station Status", url: "/", icon: Gauge },
  { title: "Stations", url: "/stations", icon: MapPin },
  { title: "Pricing", url: "/pricing", icon: Wallet },
];

const cpoInsightNav = [
  { title: "Performance", url: "/performance", icon: ChartBar },
  { title: "Revenue", url: "/revenue", icon: CurrencyInr },
  { title: "Bookings", url: "/bookings", icon: CalendarCheck },
];

function getInitials(name: string | undefined): string {
  if (!name) return "??";
  const parts = name.split(" ").filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function getRoleLabel(role: string): string {
  switch (role) {
    case "FLEET_MANAGER": return "Fleet Manager";
    case "DISCOM_MANAGER": return "DISCOM Manager";
    case "CPO": return "CPO Manager";
    default: return role;
  }
}

export function AppSidebar() {
  const [location, navigate] = useLocation();
  const { role, user, setRole } = useRole();

  const currentMainNav = role === "DISCOM_MANAGER" ? discomMainNav : role === "CPO" ? cpoMainNav : mainNav;
  const currentInsightNav = role === "DISCOM_MANAGER" ? discomInsightNav : role === "CPO" ? cpoInsightNav : insightNav;

  return (
    <Sidebar collapsible="icon" aria-label="Main navigation">
      <SidebarHeader className="p-5">
        <Link href="/" className="flex items-center gap-3 group-data-[collapsible=icon]:invisible" aria-label="VoltLink home">
          <img src="/favicon.png" alt="VoltLink" className="h-8 shrink-0 object-contain" data-testid="text-brand-name" />
        </Link>
      </SidebarHeader>
      <SidebarContent role="navigation" aria-label="Primary navigation">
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
                    <Link href={item.url} data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, "-")}`} aria-current={location === item.url ? "page" : undefined}>
                      <item.icon className="w-5 h-5" weight="duotone" aria-hidden="true" />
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
          <div className="sidebar-nav-separator mx-4 border-t border-[rgba(0,0,0,0.08)] dark:border-[#243038]" />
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
                      <Link href={item.url} data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, "-")}`} aria-current={location === item.url ? "page" : undefined}>
                        <item.icon className="w-5 h-5" weight="duotone" aria-hidden="true" />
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
        <div className="sidebar-nav-separator mx-4 border-t border-[rgba(0,0,0,0.08)] dark:border-[#243038]" />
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
                    <Link href={item.url} data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, "-")}`} aria-current={location === item.url ? "page" : undefined}>
                      <item.icon className="w-5 h-5" weight="duotone" aria-hidden="true" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-3 group-data-[collapsible=icon]:p-2 transition-all duration-200">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div className="flex flex-col cursor-pointer hover:bg-muted/50 p-2 rounded-md transition-colors w-full">
              <span className="text-micro uppercase tracking-wider text-muted-foreground font-medium transition-all duration-200 overflow-hidden mb-2 leading-normal group-data-[collapsible=icon]:invisible group-data-[collapsible=icon]:h-0 group-data-[collapsible=icon]:opacity-0 group-data-[collapsible=icon]:mb-0">
                {getRoleLabel(role)}
              </span>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 shrink-0 rounded-lg bg-muted flex items-center justify-center">
                  <span className="text-xs font-semibold text-muted-foreground">
                    {getInitials(user?.name)}
                  </span>
                </div>
                <div className="flex flex-1 flex-col overflow-hidden transition-all duration-200 group-data-[collapsible=icon]:w-0 group-data-[collapsible=icon]:opacity-0">
                  <span className="text-xs font-medium whitespace-nowrap">
                    {user?.name || "Loading..."}
                  </span>
                  <span className="text-micro text-muted-foreground font-display whitespace-nowrap">
                    {user?.email || "—"}
                  </span>
                </div>
                <CaretUp className="w-4 h-4 text-muted-foreground ml-auto transition-all duration-200 group-data-[collapsible=icon]:invisible group-data-[collapsible=icon]:w-0 group-data-[collapsible=icon]:opacity-0" weight="duotone" />
              </div>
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
              CPO Manager
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
