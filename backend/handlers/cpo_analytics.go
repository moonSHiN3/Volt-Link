package handlers

import (
        "net/http"

        "github.com/gin-gonic/gin"
)

// CpoDashboardBookingRecord matches the current CPODashboard booking row shape.
type CpoDashboardBookingRecord struct {
        ID          string  `json:"id"`
        UserType    string  `json:"userType"`
        Station     string  `json:"station"`
        Region      string  `json:"region"`
        Date        string  `json:"date"`
        DurationMins int    `json:"durationMins"`
        EnergyKwh   float64 `json:"energyKwh"`
        Revenue     float64 `json:"revenue"`
}

// CpoDashboardStationBenchmark represents a single benchmark card.
type CpoDashboardStationBenchmark struct {
        Label   string `json:"label"`
        Value   string `json:"value"`
        Subtext string `json:"subtext"`
}

// CpoDashboardAvailabilityByRegion matches the bar chart series.
type CpoDashboardAvailabilityByRegion struct {
        Region       string  `json:"region"`
        Availability float64 `json:"availability"`
        Utilization  float64 `json:"utilization"`
}

// CpoDashboardGreenCreditsSummary mirrors the green credits section.
type CpoDashboardGreenCreditsSummary struct {
        TotalCredits   float64                 `json:"totalCredits"`
        TrendPercent   float64                 `json:"trendPercent"`
        RenewableShare float64                 `json:"renewableShare"`
        CreditsSeries  []map[string]any        `json:"creditsSeries"`
}

// CpoDashboardResponse is a minimal envelope for the CPODashboard screen.
// It intentionally mirrors the existing mock shapes so the frontend can
// migrate without a large refactor.
type CpoDashboardResponse struct {
        StationBenchmarks      []CpoDashboardStationBenchmark      `json:"stationBenchmarks"`
        AvailabilityByRegion   []CpoDashboardAvailabilityByRegion  `json:"availabilityByRegion"`
        BookingRecords         []CpoDashboardBookingRecord         `json:"bookingRecords"`
        GreenCreditsSummary    CpoDashboardGreenCreditsSummary     `json:"greenCreditsSummary"`
}

// GetCpoDashboardAnalytics returns synthetic but backend-hosted analytics data
// for the CPO dashboard. For now this mirrors the existing mock data so that
// the frontend can migrate away from static TypeScript mocks while we
// progressively attach real aggregates from bookings/sessions.
func GetCpoDashboardAnalytics(c *gin.Context) {
        // NOTE: These values intentionally mirror the existing mock data
        // in frontend/client/src/shared/mock-data-cpo-dashboard.ts,
        // mock-data-performance.ts, and mock-data-revenue.ts. We keep the
        // implementation simple and deterministic for now; once the screen
        // is fully wired to the backend we can replace this with real
        // aggregates computed from sessions, bookings, and CPO consumption.

        resp := CpoDashboardResponse{
                StationBenchmarks: []CpoDashboardStationBenchmark{
                        {Label: "Avg Session Time", Value: "42 min", Subtext: "Target: 40 min"},
                        {Label: "Energy per Session", Value: "26.4 kWh", Subtext: "Best: 24.1 kWh"},
                        {Label: "Utilization Gap", Value: "6.2%", Subtext: "Across regions"},
                },
                AvailabilityByRegion: []CpoDashboardAvailabilityByRegion{
                        {Region: "Bengaluru", Availability: 96, Utilization: 71},
                        {Region: "Mumbai", Availability: 92, Utilization: 66},
                        {Region: "Delhi NCR", Availability: 94, Utilization: 69},
                        {Region: "Hyderabad", Availability: 90, Utilization: 61},
                        {Region: "Pune", Availability: 95, Utilization: 64},
                },
                BookingRecords: []CpoDashboardBookingRecord{
                        {ID: "BK-2401", UserType: "Fleet", Station: "Tech Park Station", Region: "Bengaluru", Date: "2026-02-26", DurationMins: 42, EnergyKwh: 28.4, Revenue: 380},
                        {ID: "BK-2402", UserType: "B2C", Station: "Mall Road Charging Hub", Region: "Mumbai", Date: "2026-02-26", DurationMins: 36, EnergyKwh: 22.1, Revenue: 310},
                        {ID: "BK-2403", UserType: "Fleet", Station: "Airport Road CS", Region: "Delhi NCR", Date: "2026-02-25", DurationMins: 55, EnergyKwh: 33.2, Revenue: 455},
                        {ID: "BK-2404", UserType: "B2C", Station: "Central Plaza CS", Region: "Hyderabad", Date: "2026-02-25", DurationMins: 28, EnergyKwh: 18.5, Revenue: 245},
                        {ID: "BK-2405", UserType: "Fleet", Station: "Tech Park Station", Region: "Bengaluru", Date: "2026-02-24", DurationMins: 48, EnergyKwh: 30.8, Revenue: 420},
                        {ID: "BK-2406", UserType: "B2C", Station: "Mall Road Charging Hub", Region: "Mumbai", Date: "2026-02-24", DurationMins: 40, EnergyKwh: 25.6, Revenue: 355},
                },
                GreenCreditsSummary: CpoDashboardGreenCreditsSummary{
                        TotalCredits:   12480,
                        TrendPercent:   9.6,
                        RenewableShare: 31,
                        CreditsSeries: []map[string]any{
                                {"month": "Sep", "credits": 1580},
                                {"month": "Oct", "credits": 1840},
                                {"month": "Nov", "credits": 1920},
                                {"month": "Dec", "credits": 2100},
                                {"month": "Jan", "credits": 2280},
                                {"month": "Feb", "credits": 2760},
                        },
                },
        }

        c.JSON(http.StatusOK, gin.H{
                "data": resp,
        })
}

// CpoPerformanceWeekly holds this-week vs last-week values for a metric.
type CpoPerformanceWeekly struct {
        ThisWeek int `json:"thisWeek"`
        LastWeek int `json:"lastWeek"`
}

// CpoPerformanceResponse mirrors the existing mock PerformanceData shape.
type CpoPerformanceResponse struct {
        TotalSessions    CpoPerformanceWeekly `json:"totalSessions"`
        EnergyDispensed  CpoPerformanceWeekly `json:"energyDispensed"`
        AvgUtilization   CpoPerformanceWeekly `json:"avgUtilization"`
        GreenCredits     CpoPerformanceWeekly `json:"greenCredits"`
        FleetBookings    int                  `json:"fleetBookings"`
        B2CBookings      int                  `json:"b2cBookings"`
        RenewablePercent int                  `json:"renewablePercent"`
        HistoricalTrends []map[string]any     `json:"historicalTrends"`
        TrafficData      []map[string]any     `json:"trafficData"`
}

// GetCpoPerformanceAnalytics returns synthetic performance analytics mirroring
// the frontend mock-data-performance module.
func GetCpoPerformanceAnalytics(c *gin.Context) {
        resp := CpoPerformanceResponse{
                TotalSessions:    CpoPerformanceWeekly{ThisWeek: 1847, LastWeek: 1649},
                EnergyDispensed:  CpoPerformanceWeekly{ThisWeek: 12485, LastWeek: 11560},
                AvgUtilization:   CpoPerformanceWeekly{ThisWeek: 68, LastWeek: 63},
                GreenCredits:     CpoPerformanceWeekly{ThisWeek: 3745, LastWeek: 3420},
                FleetBookings:    65,
                B2CBookings:      35,
                RenewablePercent: 28,
                HistoricalTrends: []map[string]any{
                        {"date": "Feb 26, 2026", "sessions": 156, "energy": 1024.5, "utilization": 72, "peakHour": "6:00 PM – 8:00 PM"},
                        {"date": "Feb 25, 2026", "sessions": 142, "energy": 956.8, "utilization": 68, "peakHour": "5:00 PM – 7:00 PM"},
                        {"date": "Feb 24, 2026", "sessions": 138, "energy": 891.2, "utilization": 65, "peakHour": "6:00 PM – 8:00 PM"},
                        {"date": "Feb 23, 2026", "sessions": 125, "energy": 812.3, "utilization": 61, "peakHour": "12:00 PM – 2:00 PM"},
                        {"date": "Feb 22, 2026", "sessions": 118, "energy": 767.4, "utilization": 58, "peakHour": "11:00 AM – 1:00 PM"},
                        {"date": "Feb 21, 2026", "sessions": 145, "energy": 945.6, "utilization": 70, "peakHour": "5:00 PM – 7:00 PM"},
                        {"date": "Feb 20, 2026", "sessions": 152, "energy": 998.7, "utilization": 73, "peakHour": "6:00 PM – 8:00 PM"},
                },
                TrafficData: []map[string]any{
                        {"hour": "6 AM", "sessions": 8, "energy": 52},
                        {"hour": "7 AM", "sessions": 12, "energy": 78},
                        {"hour": "8 AM", "sessions": 22, "energy": 145},
                        {"hour": "9 AM", "sessions": 35, "energy": 228},
                        {"hour": "10 AM", "sessions": 28, "energy": 182},
                        {"hour": "11 AM", "sessions": 24, "energy": 156},
                        {"hour": "12 PM", "sessions": 30, "energy": 195},
                        {"hour": "1 PM", "sessions": 32, "energy": 208},
                        {"hour": "2 PM", "sessions": 26, "energy": 169},
                        {"hour": "3 PM", "sessions": 20, "energy": 130},
                        {"hour": "4 PM", "sessions": 25, "energy": 163},
                        {"hour": "5 PM", "sessions": 38, "energy": 247},
                        {"hour": "6 PM", "sessions": 45, "energy": 293},
                        {"hour": "7 PM", "sessions": 42, "energy": 273},
                        {"hour": "8 PM", "sessions": 35, "energy": 228},
                        {"hour": "9 PM", "sessions": 22, "energy": 143},
                        {"hour": "10 PM", "sessions": 14, "energy": 91},
                        {"hour": "11 PM", "sessions": 8, "energy": 52},
                },
        }

        c.JSON(http.StatusOK, gin.H{
                "data": resp,
        })
}

// CpoRevenueWeekly holds this-week vs last-week values for a revenue metric.
type CpoRevenueWeekly struct {
        ThisWeek int `json:"thisWeek"`
        LastWeek int `json:"lastWeek"`
}

// CpoRevenueResponse mirrors the existing mock RevenueData shape.
type CpoRevenueResponse struct {
        TotalRevenue     CpoRevenueWeekly   `json:"totalRevenue"`
        RevenuePerSession CpoRevenueWeekly  `json:"revenuePerSession"`
        EnergySold       CpoRevenueWeekly   `json:"energySold"`
        AvgRate          CpoRevenueWeekly   `json:"avgRate"`
        PeakSessions     int                `json:"peakSessions"`
        PeakRevenue      int                `json:"peakRevenue"`
        PeakRate         float64            `json:"peakRate"`
        OffPeakSessions  int                `json:"offPeakSessions"`
        OffPeakRevenue   int                `json:"offPeakRevenue"`
        OffPeakRate      float64            `json:"offPeakRate"`
        TopStations      []map[string]any   `json:"topStations"`
        RevenueTrendData []map[string]any   `json:"revenueTrendData"`
        DemandForecast   []map[string]any   `json:"demandForecast"`
}

// GetCpoRevenueAnalytics returns synthetic revenue/utilization analytics
// mirroring frontend/client/src/shared/mock-data-revenue.ts.
func GetCpoRevenueAnalytics(c *gin.Context) {
        resp := CpoRevenueResponse{
                TotalRevenue:      CpoRevenueWeekly{ThisWeek: 2_847_560, LastWeek: 2_475_200},
                RevenuePerSession: CpoRevenueWeekly{ThisWeek: 423, LastWeek: 398},
                EnergySold:        CpoRevenueWeekly{ThisWeek: 284_756, LastWeek: 254_100},
                AvgRate:           CpoRevenueWeekly{ThisWeek: 10, LastWeek: 9},
                PeakSessions:   845,
                PeakRevenue:    1_520_000,
                PeakRate:       12.5,
                OffPeakSessions: 432,
                OffPeakRevenue: 745_000,
                OffPeakRate:    8.5,
                TopStations: []map[string]any{
                        {"name": "Tech Park Station", "revenue": 845_000},
                        {"name": "Mall Road Charging Hub", "revenue": 720_000},
                        {"name": "Connaught Place Station", "revenue": 658_000},
                        {"name": "HSR Layout Hub", "revenue": 524_560},
                },
                RevenueTrendData: []map[string]any{
                        {"day": "Feb 20", "revenue": 92_400},
                        {"day": "Feb 21", "revenue": 105_800},
                        {"day": "Feb 22", "revenue": 88_600},
                        {"day": "Feb 23", "revenue": 78_200},
                        {"day": "Feb 24", "revenue": 98_500},
                        {"day": "Feb 25", "revenue": 112_300},
                        {"day": "Feb 26", "revenue": 118_700},
                },
                DemandForecast: []map[string]any{
                        {"date": "Feb 27", "day": "Thursday", "sessions": 165, "demand": "High"},
                        {"date": "Feb 28", "day": "Friday", "sessions": 178, "demand": "High"},
                        {"date": "Mar 01", "day": "Saturday", "sessions": 142, "demand": "Medium"},
                        {"date": "Mar 02", "day": "Sunday", "sessions": 125, "demand": "Low"},
                        {"date": "Mar 03", "day": "Monday", "sessions": 158, "demand": "Medium"},
                        {"date": "Mar 04", "day": "Tuesday", "sessions": 162, "demand": "Medium"},
                        {"date": "Mar 05", "day": "Wednesday", "sessions": 170, "demand": "High"},
                },
        }

        c.JSON(http.StatusOK, gin.H{
                "data": resp,
        })
}

// CpoBookingsWeekly holds this-week vs last-week values for a bookings metric.
type CpoBookingsWeekly struct {
        ThisWeek int `json:"thisWeek"`
        LastWeek int `json:"lastWeek"`
}

// CpoBookingsResponse provides weekly booking analytics for the CPO Bookings page.
type CpoBookingsResponse struct {
        TotalBookings  CpoBookingsWeekly  `json:"totalBookings"`
        FleetShare     CpoBookingsWeekly  `json:"fleetShare"`
        ConsumerShare  CpoBookingsWeekly  `json:"consumerShare"`
        ConversionRate CpoBookingsWeekly  `json:"conversionRate"`
        Cancellations  CpoBookingsWeekly  `json:"cancellations"`
        TrafficData    []map[string]any   `json:"trafficData"`
        DemandForecast []map[string]any   `json:"demandForecast"`
}

// GetCpoBookingsAnalytics returns synthetic bookings analytics for the CPO Bookings Insights page.
func GetCpoBookingsAnalytics(c *gin.Context) {
        resp := CpoBookingsResponse{
                TotalBookings:  CpoBookingsWeekly{ThisWeek: 1_284, LastWeek: 1_148},
                FleetShare:     CpoBookingsWeekly{ThisWeek: 65, LastWeek: 62},
                ConsumerShare:  CpoBookingsWeekly{ThisWeek: 35, LastWeek: 38},
                ConversionRate: CpoBookingsWeekly{ThisWeek: 87, LastWeek: 84},
                Cancellations:  CpoBookingsWeekly{ThisWeek: 52, LastWeek: 61},
                TrafficData: []map[string]any{
                        {"hour": "6 AM", "bookings": 14},
                        {"hour": "7 AM", "bookings": 22},
                        {"hour": "8 AM", "bookings": 48},
                        {"hour": "9 AM", "bookings": 72},
                        {"hour": "10 AM", "bookings": 58},
                        {"hour": "11 AM", "bookings": 45},
                        {"hour": "12 PM", "bookings": 52},
                        {"hour": "1 PM", "bookings": 56},
                        {"hour": "2 PM", "bookings": 42},
                        {"hour": "3 PM", "bookings": 36},
                        {"hour": "4 PM", "bookings": 48},
                        {"hour": "5 PM", "bookings": 68},
                        {"hour": "6 PM", "bookings": 82},
                        {"hour": "7 PM", "bookings": 76},
                        {"hour": "8 PM", "bookings": 58},
                        {"hour": "9 PM", "bookings": 38},
                        {"hour": "10 PM", "bookings": 24},
                        {"hour": "11 PM", "bookings": 12},
                },
                DemandForecast: []map[string]any{
                        {"date": "Feb 27", "day": "Thursday", "sessions": 165, "demand": "High"},
                        {"date": "Feb 28", "day": "Friday", "sessions": 178, "demand": "High"},
                        {"date": "Mar 01", "day": "Saturday", "sessions": 142, "demand": "Medium"},
                        {"date": "Mar 02", "day": "Sunday", "sessions": 125, "demand": "Low"},
                        {"date": "Mar 03", "day": "Monday", "sessions": 158, "demand": "Medium"},
                        {"date": "Mar 04", "day": "Tuesday", "sessions": 162, "demand": "Medium"},
                        {"date": "Mar 05", "day": "Wednesday", "sessions": 170, "demand": "High"},
                },
        }

        c.JSON(http.StatusOK, gin.H{
                "data": resp,
        })
}

// CpoPricingBaseResponse provides the base pricing configuration currently
// used by the PricingManagement page. It mirrors mockPricingData.current
// plus the DISCOM base rates so the frontend can drop the TypeScript mocks.
type CpoPricingBaseResponse struct {
        Current struct {
                ACGrid       float64 `json:"acGrid"`
                ACRenewable  float64 `json:"acRenewable"`
                DCGrid       float64 `json:"dcGrid"`
                DCRenewable  float64 `json:"dcRenewable"`
        } `json:"current"`
        DiscomRates struct {
                Grid          float64 `json:"grid"`
                Renewable     float64 `json:"renewable"`
                PeakSurcharge float64 `json:"peakSurcharge"`
        } `json:"discomRates"`
}

// GetCpoPricingBase returns the current pricing configuration used as the
// starting point for the pricing management UI.
func GetCpoPricingBase(c *gin.Context) {
        var resp CpoPricingBaseResponse
        resp.Current.ACGrid = 9.5
        resp.Current.ACRenewable = 8.2
        resp.Current.DCGrid = 14.0
        resp.Current.DCRenewable = 12.5
        resp.DiscomRates.Grid = 6.5
        resp.DiscomRates.Renewable = 5.2
        resp.DiscomRates.PeakSurcharge = 2.0

        c.JSON(http.StatusOK, gin.H{
                "data": resp,
        })
}

