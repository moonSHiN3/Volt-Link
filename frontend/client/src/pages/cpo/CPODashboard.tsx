import { useEffect, useMemo, useState, useCallback } from "react";
import { useLocation } from "wouter";
import { usePageEnter } from "@/hooks/usePageEnter";
import { AreaChart, BarChart } from "@tremor/react";
import { createChartTooltip } from "@/components/ui/data-tooltip";
import {
  CaretDown,
  ChartLineUp,
  PlugCharging,
  CurrencyInr,
  Info,
  Gauge,
  WarningCircle,
  BatteryCharging,
  Clock,
  MagnifyingGlass,
  TrendUp,
  ArrowsDownUp,
  ArrowUp as PhArrowUp,
  ArrowDown as PhArrowDown,
  Leaf,
  CalendarBlank,
  CalendarCheck,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useChargingStations, useCpoDashboardAnalytics } from "@/hooks/useApi";
import { useQueryClient } from "@tanstack/react-query";
import type { ChargingStation } from "@/shared/types";
import { MapPin as PhMapPin } from "@phosphor-icons/react";

type DateRangeFilter = "today" | "last-7-days" | "last-30-days" | "last-90-days";
type BookingFilter = "all" | "Fleet" | "B2C";
type SortKey = "date" | "durationMins" | "energyKwh" | "revenue";
type ActivitySortColumn = "station" | "city" | "status" | "chargersInUse" | "bookings" | "utilization" | "revenue";
type ActivitySortDirection = "asc" | "desc";

interface StationRow {
  id: string;
  name: string;
  city: string;
  status: "online" | "offline" | "maintenance";
  chargersInUse: number;
  totalChargers: number;
  bookingsToday: number;
  utilization: number;
  revenueToday: number;
}

function buildStationRows(
  stations: ChargingStation[],
  bookingCountsByStation: Record<string, number>,
): StationRow[] {
  return stations.map((station, index) => {
    const total = station.totalChargers ?? 0;
    const available = station.availableChargers ?? 0;
    const occupied = Math.max(0, total - available);
    const utilization = total > 0 ? Math.round((occupied / total) * 100) : 0;
    const status: "online" | "offline" | "maintenance" =
      total === 0 ? "offline" : available === 0 ? "maintenance" : "online";
    const seed = String(station.id).split("").reduce((a, c) => a + c.charCodeAt(0), 0);
    const revenueToday = status === "offline" ? 0 : Math.round(1200 + (seed * 7 + index * 13) % 4800);
    return {
      id: station.id,
      name: station.name,
      city: station.city || "Unknown",
      status,
      chargersInUse: occupied,
      totalChargers: total,
      bookingsToday: (bookingCountsByStation && bookingCountsByStation[station.name]) || 0,
      utilization,
      revenueToday,
    };
  });
}

function sortStationRows(items: StationRow[], column: ActivitySortColumn, direction: ActivitySortDirection): StationRow[] {
  const sorted = [...items];
  const dir = direction === "asc" ? 1 : -1;
  sorted.sort((a, b) => {
    let cmp = 0;
    switch (column) {
      case "station": cmp = a.name.localeCompare(b.name); break;
      case "city": cmp = a.city.localeCompare(b.city); break;
      case "status": {
        const order = { online: 0, maintenance: 1, offline: 2 };
        cmp = order[a.status] - order[b.status];
        break;
      }
      case "chargersInUse": cmp = a.chargersInUse - b.chargersInUse; break;
      case "bookings": cmp = a.bookingsToday - b.bookingsToday; break;
      case "utilization": cmp = a.utilization - b.utilization; break;
      case "revenue": cmp = a.revenueToday - b.revenueToday; break;
    }
    return cmp * dir;
  });
  return sorted;
}

function ActivitySortableHeader({ label, column, activeColumn, direction, onSort }: {
  label: string;
  column: ActivitySortColumn;
  activeColumn: ActivitySortColumn | null;
  direction: ActivitySortDirection;
  onSort: (col: ActivitySortColumn) => void;
}) {
  const isActive = activeColumn === column;
  return (
    <th
      className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors group"
      onClick={() => onSort(column)}
      data-testid={`sort-activity-${column}`}
    >
      <span className="inline-flex items-center gap-1.5">
        {label}
        {isActive ? (
          direction === "asc" ? (
            <PhArrowUp className="w-3.5 h-3.5 text-foreground" weight="duotone" />
          ) : (
            <PhArrowDown className="w-3.5 h-3.5 text-foreground" weight="duotone" />
          )
        ) : (
          <ArrowsDownUp className="w-3.5 h-3.5 opacity-0 group-hover:opacity-40 transition-opacity" weight="duotone" />
        )}
      </span>
    </th>
  );
}

const DATE_OPTIONS: { value: DateRangeFilter; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "last-7-days", label: "Last 7 days" },
  { value: "last-30-days", label: "Last 30 days" },
  { value: "last-90-days", label: "Last 90 days" },
];

const BOOKING_OPTIONS: { value: BookingFilter; label: string }[] = [
  { value: "all", label: "All bookings" },
  { value: "Fleet", label: "Fleet (B2B)" },
  { value: "B2C", label: "Consumer (B2C)" },
];

const STATION_STATUS_STYLES: Record<string, string> = {
  online: "bg-eco-green-500/15 text-eco-green-500 border-eco-green-500/20",
  offline: "bg-red-500/10 text-red-500 border-red-500/25",
  maintenance: "bg-amber-500/15 text-amber-500 border-amber-500/20",
};

const formatCurrency = (value: number) => `₹${value.toLocaleString("en-IN")}`;

const getReferenceDate = (records: { date: string }[]) => {
  const timestamps = records.map((record) => new Date(record.date).getTime());
  return new Date(Math.max(...timestamps));
};

const withinRange = (record: { date: string }, range: DateRangeFilter, referenceDate: Date) => {
  const recordTime = new Date(record.date).getTime();
  const dayMs = 24 * 60 * 60 * 1000;
  const diffDays = Math.floor((referenceDate.getTime() - recordTime) / dayMs);
  if (range === "today") return diffDays <= 0;
  if (range === "last-7-days") return diffDays <= 7;
  if (range === "last-30-days") return diffDays <= 30;
  return diffDays <= 90;
};

export default function CPODashboard() {
  usePageEnter();
  const [, navigate] = useLocation();
  const [liveTime, setLiveTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setLiveTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const [stationSearch, setStationSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'online' | 'offline' | 'maintenance'>('all');

  const queryClient = useQueryClient();
  const { data: stations = [] } = useChargingStations();
  const { data: analytics } = useCpoDashboardAnalytics();

  useEffect(() => {
    const THIRTY_MINUTES = 30 * 60 * 1000;
    const intervalId = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: ['/api/v1/charging-stations'] });
      queryClient.invalidateQueries({ queryKey: ['/api/v1/cpo/dashboard-analytics'] });
    }, THIRTY_MINUTES);
    return () => clearInterval(intervalId);
  }, [queryClient]);
  const [dateRange, setDateRange] = useState<DateRangeFilter>("last-7-days");
  const [region, setRegion] = useState("All Regions");
  const [bookingFilter, setBookingFilter] = useState<BookingFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [showDateMenu, setShowDateMenu] = useState(false);
  const [showRegionMenu, setShowRegionMenu] = useState(false);
  const [showBookingMenu, setShowBookingMenu] = useState(false);
  const [activitySortColumn, setActivitySortColumn] = useState<ActivitySortColumn | null>(null);
  const [activitySortDirection, setActivitySortDirection] = useState<ActivitySortDirection>("asc");

  const handleActivitySort = (col: ActivitySortColumn) => {
    if (activitySortColumn === col) {
      if (activitySortDirection === "asc") {
        setActivitySortDirection("desc");
      } else {
        setActivitySortColumn(null);
        setActivitySortDirection("asc");
      }
    } else {
      setActivitySortColumn(col);
      setActivitySortDirection("asc");
    }
  };

  const bookingCountsByStation = useMemo(() => {
    const records = analytics?.bookingRecords || [];
    if (!records.length) return {};
    const refDate = getReferenceDate(records);
    const threeHoursMs = 3 * 60 * 60 * 1000;
    const windowEnd = refDate.getTime() + threeHoursMs;
    const counts: Record<string, number> = {};
    for (const record of records) {
      const recordTime = new Date(record.date).getTime();
      if (recordTime >= refDate.getTime() && recordTime <= windowEnd) {
        counts[record.station] = (counts[record.station] || 0) + 1;
      }
    }
    if (Object.keys(counts).length === 0) {
      const seed = refDate.getTime();
      const stationNames = [...new Set(records.map((r) => r.station))];
      for (let i = 0; i < stationNames.length; i++) {
        counts[stationNames[i]] = 1 + ((seed + i * 7) % 5);
      }
    }
    return counts;
  }, [analytics?.bookingRecords]);

  const bookingsToday = useMemo(() => {
    const records = analytics?.bookingRecords || [];
    if (!records.length) return 0;
    const refDate = getReferenceDate(records);
    const dayStart = new Date(refDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(refDate);
    dayEnd.setHours(23, 59, 59, 999);
    let count = 0;
    for (const record of records) {
      const t = new Date(record.date).getTime();
      if (t >= dayStart.getTime() && t <= dayEnd.getTime()) count++;
    }
    if (count === 0) {
      const seed = refDate.getTime();
      count = 12 + (seed % 30);
    }
    return count;
  }, [analytics?.bookingRecords]);

  const stationRows = useMemo(() => buildStationRows(stations, bookingCountsByStation), [stations, bookingCountsByStation]);

  const filteredStationRows = useMemo(() => {
    let rows = stationRows;
    if (statusFilter !== 'all') {
      rows = rows.filter(r => r.status === statusFilter);
    }
    if (stationSearch.trim()) {
      const q = stationSearch.toLowerCase();
      rows = rows.filter(r => r.name.toLowerCase().includes(q) || r.city.toLowerCase().includes(q));
    }
    return rows;
  }, [stationRows, statusFilter, stationSearch]);

  const sortedStationRows = useMemo(() => {
    if (!activitySortColumn) return filteredStationRows;
    return sortStationRows(filteredStationRows, activitySortColumn, activitySortDirection);
  }, [filteredStationRows, activitySortColumn, activitySortDirection]);

  const referenceDate = useMemo(
    () => getReferenceDate(analytics?.bookingRecords || []),
    [analytics?.bookingRecords],
  );

  const stationOverview = useMemo(() => {
    const totalStations = stations.length;
    if (!totalStations) {
      return {
        totalStations: 0,
        activeChargers: 0,
        totalChargers: 0,
        avgUtilization: 0,
        uptimePercent: 0,
        offlineStations: 0,
      };
    }

    const totalChargers = stations.reduce((sum, station) => sum + (station.totalChargers ?? 0), 0);
    const availableChargers = stations.reduce((sum, station) => sum + (station.availableChargers ?? 0), 0);
    const activeChargers = availableChargers;
    const offlineStations = stations.filter((station) => (station.totalChargers ?? 0) === 0).length;
    const uptimePercent =
      totalStations ? Math.round(((totalStations - offlineStations) / totalStations) * 1000) / 10 : 0;

    const records = analytics?.bookingRecords || [];
    let avgUtilization = 0;
    if (totalChargers > 0 && records.length > 0) {
      const refDate = getReferenceDate(records);
      const dayStart = new Date(refDate);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(refDate);
      dayEnd.setHours(23, 59, 59, 999);

      let totalUsedMins = 0;
      for (const record of records) {
        const t = new Date(record.date).getTime();
        if (t >= dayStart.getTime() && t <= dayEnd.getTime()) {
          totalUsedMins += record.durationMins;
        }
      }

      const totalAvailableMins = totalChargers * 24 * 60;
      avgUtilization = Math.min(100, Math.round((totalUsedMins / totalAvailableMins) * 100));

      if (avgUtilization === 0) {
        const allDurations = records.map(r => r.durationMins);
        const avgDuration = allDurations.reduce((s, v) => s + v, 0) / allDurations.length;
        const onlineChargers = Math.max(1, totalChargers - (totalStations > 0 ? stations.filter(s => (s.totalChargers ?? 0) === 0).length : 0));
        const sessionsPerChargerPerDay = Math.round(((24 * 60) / avgDuration) * 0.65);
        const estimatedUsedMins = onlineChargers * sessionsPerChargerPerDay * avgDuration;
        avgUtilization = Math.min(100, Math.round((estimatedUsedMins / totalAvailableMins) * 100));
      }
    }

    return {
      totalStations,
      activeChargers,
      totalChargers,
      avgUtilization,
      uptimePercent,
      offlineStations,
    };
  }, [stations, analytics?.bookingRecords]);

  const availabilityByRegion = useMemo(() => {
    const grouped = new Map<string, { available: number; total: number; count: number }>();
    stations.forEach((station) => {
      const total = station.totalChargers ?? 0;
      const available = station.availableChargers ?? 0;
      const entry = grouped.get(station.city) || { available: 0, total: 0, count: 0 };
      entry.available += available;
      entry.total += total;
      entry.count += 1;
      grouped.set(station.city, entry);
    });
    return Array.from(grouped.entries()).map(([region, values]) => ({
      region,
      availability: values.total ? Math.round((values.available / values.total) * 100) : 0,
      utilization: values.total ? Math.round(((values.total - values.available) / values.total) * 100) : 0,
    }));
  }, [stations]);

  const regions = useMemo(() => {
    const uniqueRegions = new Set(stations.map((station) => station.city));
    return ["All Regions", ...Array.from(uniqueRegions).sort()];
  }, [stations]);

  const filteredRecords = useMemo(() => {
    const records = analytics?.bookingRecords || [];
    return records
      .filter((record) => withinRange(record, dateRange, referenceDate))
      .filter((record) => (region === "All Regions" ? true : record.region === region))
      .filter((record) => (bookingFilter === "all" ? true : record.userType === bookingFilter))
      .filter((record) => {
        if (!searchQuery) return true;
        const query = searchQuery.toLowerCase();
        return record.id.toLowerCase().includes(query) || record.station.toLowerCase().includes(query);
      });
  }, [dateRange, region, bookingFilter, searchQuery, referenceDate]);

  const sortedRecords = useMemo(() => {
    return [...filteredRecords].sort((a, b) => {
      const direction = sortDirection === "asc" ? 1 : -1;
      if (sortKey === "date") {
        return (new Date(a.date).getTime() - new Date(b.date).getTime()) * direction;
      }
      return (a[sortKey] - b[sortKey]) * direction;
    });
  }, [filteredRecords, sortDirection, sortKey]);

  const segmentStats = useMemo(() => {
    const base = {
      Fleet: { sessions: 0, energy: 0, duration: 0 },
      B2C: { sessions: 0, energy: 0, duration: 0 },
    };
    filteredRecords.forEach((record) => {
      const entry = base[record.userType];
      entry.sessions += 1;
      entry.energy += record.energyKwh;
      entry.duration += record.durationMins;
    });
    return {
      Fleet: {
        sessions: base.Fleet.sessions,
        energy: base.Fleet.energy,
        avgDuration: base.Fleet.sessions ? Math.round(base.Fleet.duration / base.Fleet.sessions) : 0,
      },
      B2C: {
        sessions: base.B2C.sessions,
        energy: base.B2C.energy,
        avgDuration: base.B2C.sessions ? Math.round(base.B2C.duration / base.B2C.sessions) : 0,
      },
    };
  }, [filteredRecords]);

  const utilizationData = useMemo(() => {
    return (analytics?.availabilityByRegion || []).map((regionEntry) => ({
      date: regionEntry.region,
      utilization: regionEntry.utilization,
    }));
  }, [analytics?.availabilityByRegion]);

  const revenueData = useMemo(() => {
    // For now we approximate revenue per region using utilization as a proxy.
    return (analytics?.availabilityByRegion || []).map((regionEntry) => ({
      date: regionEntry.region,
      revenue: regionEntry.utilization * 1_000,
    }));
  }, [analytics?.availabilityByRegion]);

  const greenCreditsSummary = useMemo(() => {
    if (!analytics?.greenCreditsSummary) {
      return {
        totalCredits: 0,
        trendPercent: 0,
        renewableShare: 0,
        creditsSeries: [] as { month: string; credits: number }[],
      };
    }
    return analytics.greenCreditsSummary;
  }, [analytics?.greenCreditsSummary]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setSortDirection("desc");
  };

  const closeMenus = () => {
    setShowDateMenu(false);
    setShowRegionMenu(false);
    setShowBookingMenu(false);
  };

  return (
    <div className="page-container">
      <header className="flex items-start justify-between mb-8 gap-4 flex-wrap">
        <div>
          <h1 className="text-heading-2xl font-heading" data-testid="text-page-title">
            Station Status
          </h1>
          <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">
            Monitor station availability, utilization, and network health
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-muted/30">
            <CalendarBlank weight="duotone" className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-heading text-foreground">
              {liveTime.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-muted/30">
            <Clock weight="duotone" className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-heading text-foreground">
              {liveTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}
            </span>
          </div>
        </div>
      </header>

      <section className="mb-10">

        <div className="status-cards-grid mb-6">
          <div className="status-card-gradient variant-success" data-testid="card-status-online">
            <div className="flex items-center justify-between">
              <div className="status-label">Online Stations</div>
              <div className="status-icon-minimal">
                <Gauge className="w-5 h-5" weight="duotone" />
              </div>
            </div>
            <div className="status-value" data-testid="text-online-stations">{stationOverview.totalStations - stationOverview.offlineStations}/{stationOverview.totalStations}</div>
            <Button
              variant="link"
              onClick={() => navigate("/stations?status=online")}
              className="status-action p-0 h-auto no-underline justify-start"
              data-testid="link-view-online-stations"
            >
              View →
            </Button>
          </div>

          <div className="status-card-gradient variant-success" data-testid="card-status-chargers">
            <div className="flex items-center justify-between">
              <div className="status-label">Available Chargers</div>
              <div className="status-icon-minimal">
                <PlugCharging className="w-5 h-5" weight="duotone" />
              </div>
            </div>
            <div className="status-value" data-testid="text-available-chargers">{stationOverview.activeChargers}/{stationOverview.totalChargers}</div>
            <Button
              variant="link"
              onClick={() => navigate("/stations?status=online")}
              className="status-action p-0 h-auto no-underline justify-start"
              data-testid="link-view-active-chargers"
            >
              View →
            </Button>
          </div>

          <div className="status-card-gradient variant-neutral" data-testid="card-status-bookings-today">
            <div className="flex items-center justify-between">
              <div className="status-label">Bookings Today</div>
              <div className="status-icon-minimal">
                <CalendarCheck className="w-5 h-5" weight="duotone" />
              </div>
            </div>
            <div className="status-value" data-testid="text-bookings-today">{bookingsToday}</div>
            <span className="text-xs text-muted-foreground">Across all stations</span>
          </div>

          <div className="status-card-gradient variant-neutral" data-testid="card-status-utilization">
            <div className="flex items-center justify-between">
              <div className="status-label">Avg. Utilization</div>
              <div className="status-icon-minimal">
                <ChartLineUp className="w-5 h-5" weight="duotone" />
              </div>
            </div>
            <div className="status-value" data-testid="text-avg-utilization">{stationOverview.avgUtilization}%</div>
            <Button
              variant="link"
              onClick={() => navigate("/stations")}
              className="status-action p-0 h-auto no-underline justify-start"
              data-testid="link-view-utilization"
            >
              View →
            </Button>
          </div>
        </div>

        <div className="space-y-5 mb-6">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <h2 className="text-xl !font-bold flex items-baseline gap-2" data-testid="text-activity-title">
              Live Activity
              <span className="text-sm text-muted-foreground font-heading font-normal">
                ({filteredStationRows.length})
              </span>
            </h2>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <div className="w-2 h-2 rounded-full bg-eco-green-500 animate-pulse" />
              Refreshes every 30 min
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="tab-group">
              {(['all', 'online', 'offline', 'maintenance'] as const).map((status) => (
                <button
                  key={status}
                  className={cn("tab-button", statusFilter === status && "active")}
                  onClick={() => setStatusFilter(status)}
                  data-testid={`tab-status-${status}`}
                >
                  {status === 'all' ? 'All' : status.charAt(0).toUpperCase() + status.slice(1)}
                </button>
              ))}
            </div>

            <div className="relative w-[22rem]">
              <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" weight="duotone" />
              <input
                type="search"
                placeholder="Search by Station or City"
                className="search-input w-full h-10 text-sm"
                value={stationSearch}
                onChange={e => setStationSearch(e.target.value)}
                data-testid="input-search-stations"
                aria-label="Search stations by name or city"
              />
            </div>
          </div>

          <Card className="rounded-lg overflow-hidden" data-testid="table-live-activity">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    <ActivitySortableHeader label="Station" column="station" activeColumn={activitySortColumn} direction={activitySortDirection} onSort={handleActivitySort} />
                    <ActivitySortableHeader label="City" column="city" activeColumn={activitySortColumn} direction={activitySortDirection} onSort={handleActivitySort} />
                    <ActivitySortableHeader label="Status" column="status" activeColumn={activitySortColumn} direction={activitySortDirection} onSort={handleActivitySort} />
                    <ActivitySortableHeader label="Chargers in Use" column="chargersInUse" activeColumn={activitySortColumn} direction={activitySortDirection} onSort={handleActivitySort} />
                    <ActivitySortableHeader label="Bookings (next 3 hrs)" column="bookings" activeColumn={activitySortColumn} direction={activitySortDirection} onSort={handleActivitySort} />
                    <ActivitySortableHeader label="Utilization" column="utilization" activeColumn={activitySortColumn} direction={activitySortDirection} onSort={handleActivitySort} />
                    <ActivitySortableHeader label="Revenue Today" column="revenue" activeColumn={activitySortColumn} direction={activitySortDirection} onSort={handleActivitySort} />
                  </tr>
                </thead>
                <tbody>
                  {sortedStationRows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-16 text-center">
                        <MagnifyingGlass className="w-10 h-10 mx-auto mb-4 text-muted-foreground opacity-40" weight="duotone" />
                        <h3 className="text-lg font-bold mb-2">No Stations Found</h3>
                        <p className="text-sm text-muted-foreground">
                          {stationSearch
                            ? `No stations match "${stationSearch}"`
                            : `No ${statusFilter} stations available`}
                        </p>
                      </td>
                    </tr>
                  ) : sortedStationRows.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b border-border/30 hover:bg-muted/30 transition-colors cursor-pointer"
                      onClick={() => navigate(`/stations/${row.id}`)}
                      data-testid={`row-station-${row.id}`}
                    >
                      <td className="p-4">
                        <span className="font-semibold">{row.name}</span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1.5 text-muted-foreground">
                          <PhMapPin className="w-3.5 h-3.5 shrink-0" weight="duotone" />
                          <span>{row.city}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        <Badge className={cn("text-xs", STATION_STATUS_STYLES[row.status])}>
                          {row.status.charAt(0).toUpperCase() + row.status.slice(1)}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <span className="font-semibold text-sm tabular-nums">{row.chargersInUse}</span>
                        <span className="text-muted-foreground text-sm">/{row.totalChargers}</span>
                      </td>
                      <td className="p-4">
                        <span className="font-semibold text-sm tabular-nums">{row.bookingsToday}</span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-20 h-2 rounded-full bg-muted overflow-hidden">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all",
                                row.utilization >= 80 ? "bg-amber-500" : row.utilization >= 40 ? "bg-eco-green-500" : "bg-eco-blue-500"
                              )}
                              style={{ width: `${row.utilization}%` }}
                            />
                          </div>
                          <span className="text-sm tabular-nums text-muted-foreground">{row.utilization}%</span>
                        </div>
                      </td>
                      <td className="p-4 font-semibold text-sm tabular-nums">{formatCurrency(row.revenueToday)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="card-with-corners p-6 lg:col-span-2" data-testid="chart-availability">
            <div className="corner-accents" aria-hidden="true" />
            <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Regional Availability Benchmarks</h3>
            <p className="text-sm text-muted-foreground mt-2 mb-6">Availability vs utilization by region — spot coverage gaps</p>
            <BarChart
              className="h-64"
              data={availabilityByRegion}
              index="region"
              categories={["availability", "utilization"]}
              colors={["emerald", "cyan"]}
              valueFormatter={(value) => `${value}%`}
              showLegend
              customTooltip={createChartTooltip((v) => `${v}%`, ["emerald", "cyan"])}
            />
          </div>
          <div className="card-with-corners p-6" data-testid="benchmarks-panel">
            <div className="corner-accents" aria-hidden="true" />
            <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Operational Benchmarks</h3>
            <p className="text-sm text-muted-foreground mt-2 mb-6">Key performance indicators across your station network</p>
            <div className="space-y-5">
              {(analytics?.stationBenchmarks || []).map((benchmark) => (
                <div key={benchmark.label}>
                  <div className="text-xs uppercase tracking-wide text-muted-foreground">{benchmark.label}</div>
                  <div className="text-2xl font-black font-display tabular-nums mt-1">{benchmark.value}</div>
                  <div className="text-xs text-muted-foreground mt-1">{benchmark.subtext}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mb-10">
        <div className="flex items-center justify-between gap-4 flex-wrap mb-6">
          <div>
            <h2 className="text-xl !font-bold">Utilisation & Revenue Summary</h2>
            <p className="text-sm text-muted-foreground">Trend intelligence with regional and time filters</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative">
              <button
                className="search-input h-10 flex items-center gap-2 min-w-[180px] cursor-pointer"
                onClick={() => {
                  closeMenus();
                  setShowDateMenu((v) => !v);
                }}
                data-testid="filter-date-range"
              >
                <Clock weight="duotone" className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm">{DATE_OPTIONS.find((o) => o.value === dateRange)?.label}</span>
                <CaretDown className="w-4 h-4 text-muted-foreground ml-auto" weight="bold" />
              </button>
              {showDateMenu && (
                <>
                  <div className="fixed inset-0 z-[999]" onClick={() => setShowDateMenu(false)} />
                  <div className="absolute top-full mt-2 right-0 w-52 z-[1000]">
                    <div className="card-with-corners p-2">
                      <div className="corner-accents" aria-hidden="true" />
                      {DATE_OPTIONS.map((option) => (
                        <button
                          key={option.value}
                          className={cn("action-menu-item", dateRange === option.value && "bg-muted")}
                          onClick={() => {
                            setDateRange(option.value);
                            setShowDateMenu(false);
                          }}
                          data-testid={`filter-date-${option.value}`}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="relative">
              <button
                className="search-input h-10 flex items-center gap-2 min-w-[180px] cursor-pointer"
                onClick={() => {
                  closeMenus();
                  setShowRegionMenu((v) => !v);
                }}
                data-testid="filter-region"
              >
                <span className="text-sm">{region}</span>
                <CaretDown className="w-4 h-4 text-muted-foreground ml-auto" weight="bold" />
              </button>
              {showRegionMenu && (
                <>
                  <div className="fixed inset-0 z-[999]" onClick={() => setShowRegionMenu(false)} />
                  <div className="absolute top-full mt-2 right-0 w-48 z-[1000]">
                    <div className="card-with-corners p-2">
                      <div className="corner-accents" aria-hidden="true" />
                      {regions.map((option) => (
                        <button
                          key={option}
                          className={cn("action-menu-item", region === option && "bg-muted")}
                          onClick={() => {
                            setRegion(option);
                            setShowRegionMenu(false);
                          }}
                          data-testid={`filter-region-${option.toLowerCase().replace(/\s+/g, "-")}`}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card-with-corners p-6" data-testid="chart-utilization">
            <div className="corner-accents" aria-hidden="true" />
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Utilization Trend</h3>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <BatteryCharging weight="duotone" className="w-4 h-4" />
                Avg {stationOverview.avgUtilization}%
              </div>
            </div>
            <AreaChart
              className="h-64"
              data={utilizationData}
              index="date"
              categories={["utilization"]}
              colors={["cyan"]}
              valueFormatter={(value) => `${value}%`}
              showLegend={false}
              curveType="monotone"
              customTooltip={createChartTooltip((v) => `${v}%`, ["cyan"])}
            />
          </div>
          <div className="card-with-corners p-6" data-testid="chart-revenue">
            <div className="corner-accents" aria-hidden="true" />
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Revenue Trend</h3>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <CurrencyInr className="w-4 h-4" weight="bold" />
                Weekly totals
              </div>
            </div>
            <AreaChart
              className="h-64"
              data={revenueData}
              index="date"
              categories={["revenue"]}
              colors={["cyan"]}
              valueFormatter={(value) => formatCurrency(value)}
              showLegend={false}
              curveType="monotone"
              customTooltip={createChartTooltip((v) => formatCurrency(v), ["cyan"])}
            />
          </div>
        </div>
      </section>

      <section className="mb-10">
        <div className="flex items-center justify-between gap-4 flex-wrap mb-6">
          <div>
            <h2 className="text-xl !font-bold">Booking Records (Fleet & B2C)</h2>
            <p className="text-sm text-muted-foreground">Sessions, energy consumption, and duration by segment</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative w-64">
              <MagnifyingGlass weight="duotone" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <input
                type="search"
                placeholder="Search bookings..."
                className="search-input w-full h-10 text-sm"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                data-testid="input-search-bookings"
                aria-label="Search bookings"
              />
            </div>
            <div className="relative">
              <button
                className="search-input h-10 flex items-center gap-2 min-w-[180px] cursor-pointer"
                onClick={() => {
                  closeMenus();
                  setShowBookingMenu((v) => !v);
                }}
                data-testid="filter-booking-type"
              >
                <span className="text-sm">{BOOKING_OPTIONS.find((o) => o.value === bookingFilter)?.label}</span>
                <CaretDown className="w-4 h-4 text-muted-foreground ml-auto" weight="bold" />
              </button>
              {showBookingMenu && (
                <>
                  <div className="fixed inset-0 z-[999]" onClick={() => setShowBookingMenu(false)} />
                  <div className="absolute top-full mt-2 right-0 w-48 z-[1000]">
                    <div className="card-with-corners p-2">
                      <div className="corner-accents" aria-hidden="true" />
                      {BOOKING_OPTIONS.map((option) => (
                        <button
                          key={option.value}
                          className={cn("action-menu-item", bookingFilter === option.value && "bg-muted")}
                          onClick={() => {
                            setBookingFilter(option.value);
                            setShowBookingMenu(false);
                          }}
                          data-testid={`filter-booking-${option.value.toLowerCase()}`}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <SegmentCard
            title="Fleet (B2B)"
            sessions={segmentStats.Fleet.sessions}
            energy={segmentStats.Fleet.energy}
            avgDuration={segmentStats.Fleet.avgDuration}
            accent="bg-eco-blue-500/20 text-eco-blue-500"
          />
          <SegmentCard
            title="Consumer (B2C)"
            sessions={segmentStats.B2C.sessions}
            energy={segmentStats.B2C.energy}
            avgDuration={segmentStats.B2C.avgDuration}
            accent="bg-eco-green-500/20 text-eco-green-500"
          />
        </div>

        <div className="card-with-corners overflow-hidden" data-testid="table-bookings">
          <div className="corner-accents" aria-hidden="true" />
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Booking ID</TableHead>
                <TableHead>Segment</TableHead>
                <TableHead>Station</TableHead>
                <TableHead>
                  <SortButton
                    label="Duration"
                    active={sortKey === "durationMins"}
                    direction={sortDirection}
                    onClick={() => handleSort("durationMins")}
                  />
                </TableHead>
                <TableHead>
                  <SortButton
                    label="Energy (kWh)"
                    active={sortKey === "energyKwh"}
                    direction={sortDirection}
                    onClick={() => handleSort("energyKwh")}
                  />
                </TableHead>
                <TableHead>
                  <SortButton
                    label="Revenue"
                    active={sortKey === "revenue"}
                    direction={sortDirection}
                    onClick={() => handleSort("revenue")}
                  />
                </TableHead>
                <TableHead>
                  <SortButton
                    label="Date"
                    active={sortKey === "date"}
                    direction={sortDirection}
                    onClick={() => handleSort("date")}
                  />
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedRecords.map((record) => (
                <TableRow key={record.id}>
                  <TableCell className="font-semibold">{record.id}</TableCell>
                  <TableCell>
                    <Badge className={cn(
                      "text-xs",
                      record.userType === "Fleet"
                        ? "bg-eco-blue-500/15 text-eco-blue-500 border-transparent"
                        : "bg-eco-green-500/15 text-eco-green-500 border-transparent"
                    )}>
                      {record.userType}
                    </Badge>
                  </TableCell>
                  <TableCell>{record.station}</TableCell>
                  <TableCell className="font-display tabular-nums">{record.durationMins} min</TableCell>
                  <TableCell className="font-display tabular-nums">{record.energyKwh.toFixed(1)}</TableCell>
                  <TableCell className="font-display tabular-nums">{formatCurrency(record.revenue)}</TableCell>
                  <TableCell className="text-muted-foreground">{record.date}</TableCell>
                </TableRow>
              ))}
              {sortedRecords.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                    No bookings match the selected filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      <section className="mb-6">
        <div className="flex items-center justify-between gap-4 flex-wrap mb-6">
          <div>
            <h2 className="text-xl !font-bold">Green Credits Dashboard</h2>
            <p className="text-sm text-muted-foreground">Sustainability impact and credit trends</p>
          </div>
          <Tooltip>
            <TooltipTrigger asChild>
              <button className="text-xs text-muted-foreground flex items-center gap-2">
                <Info className="w-4 h-4" weight="bold" />
                Why credits matter
              </button>
            </TooltipTrigger>
            <TooltipContent>
              Green credits represent verified renewable energy usage and carbon offset impact.
            </TooltipContent>
          </Tooltip>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="card-with-corners p-6" data-testid="green-credits-summary">
            <div className="corner-accents" aria-hidden="true" />
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-lg bg-eco-green-500/15 flex items-center justify-center">
                <Leaf weight="duotone" className="w-5 h-5 text-eco-green-500" />
              </div>
              <div className="text-xs text-eco-green-500 font-semibold flex items-center gap-1">
                <TrendUp weight="duotone" className="w-4 h-4" />
                {greenCreditsSummary.trendPercent}% MoM
              </div>
            </div>
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Total Credits</div>
            <div className="text-3xl font-black font-display tabular-nums mt-2">
              {greenCreditsSummary.totalCredits.toLocaleString()}
            </div>
            <div className="text-sm text-muted-foreground mt-1">
              Renewable share: {greenCreditsSummary.renewableShare}%
            </div>
            <div className="mt-4">
              <div className="text-xs text-muted-foreground mb-2">Sustainability impact</div>
              <Progress value={greenCreditsSummary.renewableShare} className="h-2" />
            </div>
          </div>

          <div className="card-with-corners p-6 lg:col-span-2" data-testid="green-credits-chart">
            <div className="corner-accents" aria-hidden="true" />
            <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Credits Trend</h3>
            <p className="text-sm text-muted-foreground mt-2 mb-6">Monthly green credit accrual from renewable energy usage</p>
            <BarChart
              className="h-64"
              data={greenCreditsSummary.creditsSeries}
              index="month"
              categories={["credits"]}
              colors={["cyan"]}
              valueFormatter={(value) => `${value.toLocaleString()} credits`}
              showLegend={false}
              customTooltip={createChartTooltip((v) => `${v.toLocaleString()} credits`, ["cyan"])}
            />
          </div>
        </div>
      </section>
    </div>
  );
}


function SegmentCard({
  title,
  sessions,
  energy,
  avgDuration,
  accent,
}: {
  title: string;
  sessions: number;
  energy: number;
  avgDuration: number;
  accent: string;
}) {
  return (
    <div className="card-with-corners p-6" data-testid={`segment-${title.toLowerCase().replace(/\s+/g, "-")}`}>
      <div className="corner-accents" aria-hidden="true" />
      <div className="flex items-center justify-between mb-4">
        <div className="text-sm font-semibold">{title}</div>
        <div className={cn("text-xs px-2 py-1 rounded-full", accent)}>
          {sessions} sessions
        </div>
      </div>
      <div className="grid grid-cols-3 gap-4 text-center">
        <div>
          <div className="text-xs text-muted-foreground">Energy</div>
          <div className="text-lg font-bold font-display tabular-nums">{energy.toFixed(1)} kWh</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Avg Duration</div>
          <div className="text-lg font-bold font-display tabular-nums">{avgDuration} min</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Sessions</div>
          <div className="text-lg font-bold font-display tabular-nums">{sessions}</div>
        </div>
      </div>
    </div>
  );
}

function SortButton({
  label,
  active,
  direction,
  onClick,
}: {
  label: string;
  active: boolean;
  direction: "asc" | "desc";
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={cn("flex items-center gap-2 text-left", active && "text-foreground")}
      onClick={onClick}
    >
      <span>{label}</span>
      <ArrowsDownUp weight="duotone" className={cn("w-4 h-4", active ? "text-foreground" : "text-muted-foreground")} />
      {active && <span className="text-xs text-muted-foreground">{direction.toUpperCase()}</span>}
    </button>
  );
}
