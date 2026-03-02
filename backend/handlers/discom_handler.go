package handlers

import (
	"net/http"
	"sort"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

// GetDiscomDashboard godoc
// @Summary Get DISCOM Dashboard
// @Description Gives system-level consumption and generation insights
// @Tags discom
// @Accept json
// @Produce json
// @Param source_id query string false "Energy Source ID filter"
// @Param start_date query string false "Start Date (YYYY-MM-DD)"
// @Param end_date query string false "End Date (YYYY-MM-DD)"
// @Success 200 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /discom/dashboard [get]
func GetDiscomDashboard(c *gin.Context) {
	sourceID := c.Query("source_id")
	startDateStr := c.Query("start_date")
	endDateStr := c.Query("end_date")

	now := time.Now()
	startOfDay := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())
	endOfDay := startOfDay.Add(24 * time.Hour)

	if startDateStr != "" {
		if parsed, err := time.Parse("2006-01-02", startDateStr); err == nil {
			startOfDay = parsed
		}
	}
	if endDateStr != "" {
		if parsed, err := time.Parse("2006-01-02", endDateStr); err == nil {
			endOfDay = parsed.Add(24 * time.Hour)
		}
	}

	genQuery := database.DB.Model(&models.DiscomPowerGeneration{}).Where("date >= ? AND date < ?", startOfDay, endOfDay)
	if sourceID != "" && sourceID != "all" {
		genQuery = genQuery.Where("energy_source_id = ?", sourceID)
	}
	var totalGenKw float64
	genQuery.Select("COALESCE(SUM(generation_kw), 0)").Scan(&totalGenKw)

	conQuery := database.DB.Model(&models.CPOConsumption{}).Where("date >= ? AND date < ?", startOfDay, endOfDay)
	if sourceID != "" && sourceID != "all" {
		conQuery = conQuery.Where("energy_source_id = ?", sourceID)
	}
	var totalConKw float64
	conQuery.Select("COALESCE(SUM(net_consumption), 0)").Scan(&totalConKw)

	c.JSON(http.StatusOK, gin.H{
		"total_generation_kw":  totalGenKw,
		"total_consumption_kw": totalConKw,
		"start_date":           startOfDay,
		"end_date":             endOfDay,
	})
}

// GetDiscomPowerGeneration godoc
// @Summary Get DISCOM Power Generation
// @Description Gives power generation by source & time-to-grid metrics
// @Tags discom
// @Accept json
// @Produce json
// @Param source_id query string false "Energy Source ID filter"
// @Param start_date query string false "Start Date (YYYY-MM-DD)"
// @Param end_date query string false "End Date (YYYY-MM-DD)"
// @Success 200 {array} models.DiscomPowerGeneration
// @Failure 500 {object} map[string]interface{}
// @Router /discom/power-generation [get]
func GetDiscomPowerGeneration(c *gin.Context) {
	sourceID := c.Query("source_id")
	startDateStr := c.Query("start_date")
	endDateStr := c.Query("end_date")

	query := database.DB.Preload("EnergySource").Order("date DESC")

	if startDateStr != "" {
		if parsed, err := time.Parse("2006-01-02", startDateStr); err == nil {
			query = query.Where("date >= ?", parsed)
		}
	}
	if endDateStr != "" {
		if parsed, err := time.Parse("2006-01-02", endDateStr); err == nil {
			query = query.Where("date <= ?", parsed.Add(24*time.Hour-time.Second))
		}
	}
	if sourceID != "" && sourceID != "all" {
		query = query.Where("energy_source_id = ?", sourceID)
	}

	var generations []models.DiscomPowerGeneration
	if err := query.Find(&generations).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, generations)
}

// GetDiscomConsumption godoc
// @Summary Get DISCOM Consumption
// @Description Gives historical vs real-time consumption patterns
// @Tags discom
// @Accept json
// @Produce json
// @Param source_id query string false "Energy Source ID filter"
// @Param grid_id query string false "Grid Location ID filter"
// @Param cpo_id query string false "CPO Location ID filter"
// @Param start_date query string false "Start Date (YYYY-MM-DD)"
// @Param end_date query string false "End Date (YYYY-MM-DD)"
// @Success 200 {array} models.CPOConsumption
// @Failure 500 {object} map[string]interface{}
// @Router /discom/consumption [get]
func GetDiscomConsumption(c *gin.Context) {
	sourceID := c.Query("source_id")
	gridID := c.Query("grid_id")
	cpoID := c.Query("cpo_id")
	startDateStr := c.Query("start_date")
	endDateStr := c.Query("end_date")

	query := database.DB.Preload("CPOLocation").Preload("CPOLocation.GridLocation").Preload("EnergySource").Order("date DESC")

	if gridID != "" && gridID != "all" {
		query = query.Joins("JOIN cpo_locations ON cpo_consumptions.cpo_location_id = cpo_locations.id").
			Where("cpo_locations.grid_location_id = ?", gridID)
	}

	if startDateStr != "" {
		if parsed, err := time.Parse("2006-01-02", startDateStr); err == nil {
			query = query.Where("cpo_consumptions.date >= ?", parsed)
		}
	}
	if endDateStr != "" {
		if parsed, err := time.Parse("2006-01-02", endDateStr); err == nil {
			query = query.Where("cpo_consumptions.date <= ?", parsed.Add(24*time.Hour-time.Second))
		}
	}
	if sourceID != "" && sourceID != "all" {
		query = query.Where("cpo_consumptions.energy_source_id = ?", sourceID)
	}
	if cpoID != "" && cpoID != "all" {
		// handle cpo_id filtering
		if parsedCpoId, err := strconv.ParseInt(cpoID, 10, 64); err == nil {
			query = query.Where("cpo_consumptions.cpo_location_id = ?", parsedCpoId)
		}
	}

	var consumption []models.CPOConsumption
	if err := query.Find(&consumption).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, consumption)
}

// GetDiscomRevenue godoc
// @Summary Get DISCOM Revenue
// @Description Gives revenue overview by period and CPO
// @Tags discom
// @Accept json
// @Produce json
// @Param source_id query string false "Energy Source ID filter"
// @Param start_date query string false "Start Date (YYYY-MM-DD)"
// @Param end_date query string false "End Date (YYYY-MM-DD)"
// @Success 200 {array} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /discom/revenue [get]
func GetDiscomRevenue(c *gin.Context) {
	sourceID := c.Query("source_id")
	startDateStr := c.Query("start_date")
	endDateStr := c.Query("end_date")

	type RevenueResult struct {
		Date           time.Time `json:"date"`
		CPOLocationID  int64     `json:"cpo_location_id"`
		CPOName        string    `json:"cpo_name"`
		GridLocationID string    `json:"grid_location_id"`
		GridName       string    `json:"grid_name"`
		Revenue        float64   `json:"revenue"`
	}
	var results []RevenueResult

	query := database.DB.Table("cpo_consumptions c").
		Select(`c.date,
			c.cpo_location_id,
			loc.name as cpo_name,
			loc.grid_location_id as grid_location_id,
			g.name as grid_name,
			ROUND(COALESCE(SUM(c.net_consumption * t.base_price_per_kwh), 0)::numeric, 2) as revenue`).
		Joins("JOIN cpo_locations loc ON c.cpo_location_id = loc.id").
		Joins("JOIN grid_locations g ON loc.grid_location_id = g.id").
		Joins("LEFT JOIN grid_tariffs t ON loc.grid_location_id = t.location_id AND c.energy_source_id = t.energy_source_id")

	if startDateStr != "" {
		if parsed, err := time.Parse("2006-01-02", startDateStr); err == nil {
			query = query.Where("c.date >= ?", parsed)
		}
	}
	if endDateStr != "" {
		if parsed, err := time.Parse("2006-01-02", endDateStr); err == nil {
			query = query.Where("c.date <= ?", parsed.Add(24*time.Hour-time.Second))
		}
	}
	if sourceID != "" && sourceID != "all" {
		query = query.Where("c.energy_source_id = ?", sourceID)
	}

	err := query.Group("c.date, c.cpo_location_id, loc.name, loc.grid_location_id, g.name").
		Order("c.date DESC").
		Scan(&results).Error

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, results)
}

type CPOForecastWithGrid struct {
	CPOLocationID  int64     `json:"cpo_location_id"`
	GridLocationID string    `json:"grid_location_id"`
	Date           time.Time `json:"date"`
	ForecastKw     float64   `json:"forecast_kw"`
	CPOName        string    `json:"cpo_name,omitempty"`
}

type DiscomDemandForecastResponse struct {
	Grid []models.DiscomDemandForecast `json:"grid"`
	CPOs []CPOForecastWithGrid         `json:"cpos"`
}

// GetDiscomDemandForecast godoc
// @Summary Get DISCOM Demand Forecast
// @Description Gives forecasted demand data at grid level, aggregated from charging stations, with per-CPO breakdown
// @Tags discom
// @Accept json
// @Produce json
// @Param horizon_days query int false "Forecast horizon in days (default 90)"
// @Success 200 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /discom/demand-forecast [get]
func GetDiscomDemandForecast(c *gin.Context) {
	// Optional horizon override, defaults to 90 days to support 7/30/90 filters on the frontend.
	horizonDays := 90
	if hStr := c.Query("horizon_days"); hStr != "" {
		if parsed, err := strconv.Atoi(hStr); err == nil && parsed > 0 && parsed <= 365 {
			horizonDays = parsed
		}
	}

	// Load all charging stations that belong to a grid.
	var stations []models.CPOLocation
	if err := database.DB.Where("grid_location_id IS NOT NULL AND grid_location_id <> ''").Find(&stations).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	type gridKey struct {
		GridID string
		Date   time.Time
	}

	aggregated := make(map[gridKey]float64)
	var cpoForecasts []CPOForecastWithGrid

	for _, s := range stations {
		points, err := computeStationForecast(s.ID, horizonDays)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		for _, p := range points {
			day := p.Date.Truncate(24 * time.Hour)
			k := gridKey{GridID: s.GridLocationID, Date: day}
			aggregated[k] += p.ForecastKw

			cpoForecasts = append(cpoForecasts, CPOForecastWithGrid{
				CPOLocationID:  s.ID,
				GridLocationID: s.GridLocationID,
				Date:           day,
				ForecastKw:     p.ForecastKw,
				CPOName:        s.Name,
			})
		}
	}

	forecasts := make([]models.DiscomDemandForecast, 0, len(aggregated))
	for k, v := range aggregated {
		forecasts = append(forecasts, models.DiscomDemandForecast{
			Date:           k.Date,
			GridLocationID: k.GridID,
			ForecastKw:     v,
		})
	}

	// Sort by date ASC then grid_location_id for consistent output.
	sort.Slice(forecasts, func(i, j int) bool {
		if !forecasts[i].Date.Equal(forecasts[j].Date) {
			return forecasts[i].Date.Before(forecasts[j].Date)
		}
		return forecasts[i].GridLocationID < forecasts[j].GridLocationID
	})

	c.JSON(http.StatusOK, DiscomDemandForecastResponse{
		Grid: forecasts,
		CPOs: cpoForecasts,
	})
}

// GetDiscomCredits godoc
// @Summary Get DISCOM Credits
// @Description Gives credits tied to ONDC, V2G, Battery, Green
// @Tags discom
// @Accept json
// @Produce json
// @Success 200 {array} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /discom/credits [get]
func GetDiscomCredits(c *gin.Context) {
	type CreditSummary struct {
		TransactionType string  `json:"transaction_type"`
		TotalAmount     float64 `json:"total_amount"`
	}

	var specificTypes = []string{"v2g_credit", "energy_credit", "battery_credit", "green_credit"}
	var summary []CreditSummary

	if err := database.DB.Model(&models.EnergyCreditTransaction{}).
		Where("transaction_type IN ?", specificTypes).
		Select("transaction_type, SUM(credit_amount) as total_amount").
		Group("transaction_type").
		Scan(&summary).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, summary)
}
