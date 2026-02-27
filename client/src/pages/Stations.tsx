import { useState } from "react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { StationCard } from "@/components/data-display/StationCard";
import { StatusBadge } from "@/components/data-display/StatusBadge";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, MapPin, Filter, Plug, IndianRupee, Navigation, Loader2 } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip } from "recharts";
import { useChargingStations, useStationForecast } from "@/hooks/useApi";
import type { ChargingStation } from "@/shared/types";

export default function Stations() {
  useDocumentTitle("Charging Stations");
  const [searchQuery, setSearchQuery] = useState("");
  const [gridFilter, setGridFilter] = useState<string>("all");
  const [selectedStation, setSelectedStation] = useState<ChargingStation | null>(null);
  const [forecastHorizon, setForecastHorizon] = useState<"7d" | "30d" | "3m">("7d");

  const { data: stations = [], isLoading } = useChargingStations();

  const selectedStationId = selectedStation ? Number(selectedStation.id) : undefined;
  const {
    data: stationForecast = [],
    isLoading: forecastLoading,
  } = useStationForecast(selectedStationId, forecastHorizon);

  const filteredStations = stations.filter((s) => {
    const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.cpoName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesGrid = gridFilter === "all" || s.gridWindow === gridFilter;
    return matchesSearch && matchesGrid;
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div>
      <div className="p-8 space-y-8 max-w-[1600px] mx-auto">
        <div>
          <h1 className="text-heading-2xl font-heading" data-testid="text-stations-title">
            Charging Stations
          </h1>
          <p className="text-sm text-muted-foreground mt-2 tracking-[0.02em]">
            Discover and monitor charging infrastructure
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none z-10" />
            <input
              placeholder="Search stations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
              data-testid="input-search-stations"
            />
          </div>
          <Select value={gridFilter} onValueChange={setGridFilter}>
            <SelectTrigger className="w-[160px] rounded-md" data-testid="select-grid-filter">
              <Filter className="w-3 h-3 mr-1.5" />
              <SelectValue placeholder="Grid" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Windows</SelectItem>
              <SelectItem value="peak">Peak</SelectItem>
              <SelectItem value="off-peak">Off-Peak</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between gap-2 mb-5">
              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-muted-foreground" />
                <span className="text-base font-semibold">
                  {filteredStations.length} Stations
                </span>
              </div>
            </div>
            {filteredStations.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredStations.map((station, i) => (
                  <StationCard
                    key={station.id}
                    station={station}
                    index={i}
                    onClick={() =>
                      setSelectedStation(
                        selectedStation?.id === station.id ? null : station
                      )
                    }
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-20">
                <MapPin className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-20" />
                <p className="text-sm text-muted-foreground">No stations found</p>
              </div>
            )}
          </div>

          <div>
            {selectedStation ? (
              <Card className="p-6 rounded-lg" data-testid="card-station-detail">
                <div className="flex items-center gap-3.5 mb-5">
                  <div className="w-11 h-11 rounded-lg bg-eco-green-500/10 flex items-center justify-center">
                    <MapPin className="w-5 h-5 text-eco-green-500" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">{selectedStation.name}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{selectedStation.cpoName}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">Grid Window</span>
                    <StatusBadge status={selectedStation.gridWindow} />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Plug className="w-3 h-3 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">Chargers</span>
                    </div>
                    <span className="text-xs font-heading tabular-nums">
                      {selectedStation.availableChargers}/{selectedStation.totalChargers} available
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <IndianRupee className="w-3 h-3 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">Price</span>
                    </div>
                    <span className="text-xs font-heading tabular-nums font-semibold">
                      Rs.{selectedStation.pricePerKwh}/kWh
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">City</span>
                    <span className="text-xs">{selectedStation.city}</span>
                  </div>
                  <div className="flex items-center gap-1.5 pt-2 border-t border-border/30">
                    <Navigation className="w-3 h-3 text-muted-foreground" />
                    <span className="text-[10px] text-muted-foreground font-heading tabular-nums">
                      {selectedStation.latitude.toFixed(4)}, {selectedStation.longitude.toFixed(4)}
                    </span>
                  </div>

                  <div className="pt-4 space-y-3 border-t border-border/30">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">Demand Forecast</span>
                      <Select value={forecastHorizon} onValueChange={(v) => setForecastHorizon(v as "7d" | "30d" | "3m")}>
                        <SelectTrigger className="w-[130px] h-7 rounded-md">
                          <SelectValue placeholder="Range" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="7d">Next 7 days</SelectItem>
                          <SelectItem value="30d">Next 30 days</SelectItem>
                          <SelectItem value="3m">Next 3 months</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="h-[140px]">
                      {forecastLoading ? (
                        <div className="flex items-center justify-center h-full">
                          <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                        </div>
                      ) : stationForecast.length === 0 ? (
                        <p className="text-[10px] text-muted-foreground text-center">
                          Not enough data to forecast demand for this station yet.
                        </p>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart
                            data={stationForecast.map((f) => ({
                              date: new Date(f.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
                              forecast_kw: f.forecast_kw,
                            }))}
                          >
                            <defs>
                              <linearGradient id="stationForecast" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                            <XAxis dataKey="date" hide />
                            <YAxis className="text-[10px]" />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: "rgba(0,0,0,0.8)",
                                border: "none",
                                borderRadius: "8px",
                                color: "#fff",
                              }}
                              formatter={(value: number) => [`${value.toFixed(0)} kW`, "Forecast"]}
                            />
                            <Area
                              type="monotone"
                              dataKey="forecast_kw"
                              stroke="#10b981"
                              fillOpacity={1}
                              fill="url(#stationForecast)"
                              name="Forecasted Demand (kW)"
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            ) : (
              <div className="text-center py-20">
                <MapPin className="w-10 h-10 mx-auto mb-4 text-muted-foreground opacity-20" />
                <p className="text-sm text-muted-foreground">Select a station</p>
                <p className="text-xs text-muted-foreground mt-1.5">
                  Click on a station card to see details
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
