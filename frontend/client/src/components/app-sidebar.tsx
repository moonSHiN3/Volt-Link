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
  Coins,
  CalendarCheck,
  SignOut,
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
  { title: "Rate Configuration", url: "/discom/rates", icon: CurrencyInr },
];

const discomInsightNav = [
  { title: "Power Generation", url: "/discom/power", icon: Lightning },
  { title: "Asset Control", url: "/discom/assets", icon: Gauge },
  // { title: "Credits", url: "/discom/credits", icon: CoinVertical }, // Hidden for now, may need in future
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

export function AppSidebar() {
  const [location] = useLocation();
  const { role, logout } = useRole();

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
      <SidebarFooter className="p-3 group-data-[collapsible=icon]:p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={logout}
              tooltip="Sign Out"
              className="text-muted-foreground hover:text-foreground"
              data-testid="button-logout"
            >
              <SignOut className="w-5 h-5" weight="duotone" aria-hidden="true" />
              <span>Sign Out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
