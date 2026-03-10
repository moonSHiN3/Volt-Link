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
// @Param discom_id path string true "DISCOM ID"
// @Param source_id query string false "Energy Source ID filter"
// @Param start_date query string false "Start Date (YYYY-MM-DD)"
// @Param end_date query string false "End Date (YYYY-MM-DD)"
// @Success 200 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /discoms/{discom_id}/dashboard [get]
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

// GetAllDiscomPowerGenerationRecords godoc
// @Summary Get all DISCOM power generation records
// @Description Get a paginated list of aggregated power generation records for a DISCOM.
// @Tags discom
// @Param discom_id path string true "DISCOM ID"
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} PaginatedResponse
// @Failure 500 {object} map[string]interface{}
// @Router /discoms/{discom_id}/power-generation-records [get]
func GetAllDiscomPowerGenerationRecords(c *gin.Context) {
	sourceID := c.Query("source_id")
	startDateStr := c.Query("start_date")
	endDateStr := c.Query("end_date")

	query := database.DB.Table("discom_power_generations").
		Select("DATE(date) as report_date, energy_source_id, SUM(generation_kw) as generation_kw, time_of_day").
		Group("DATE(date), energy_source_id, time_of_day").
		Order("DATE(date) DESC")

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

	type AggregatedGen struct {
		ReportDate     string  `json:"report_date"`
		EnergySourceID string  `json:"energy_source_id"`
		GenerationKw   float64 `json:"generation_kw"`
		TimeOfDay      string  `json:"time_of_day"`
	}

	var results []AggregatedGen
	resp, err := Paginate(query, ParsePagination(c), &results)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Map back to models for frontend compatibility if needed, or just return results
	// For simplicity and to avoid model field mismatches, we'll return a customized structure or the results.
	// But the frontend expects models.DiscomPowerGeneration. Let's map it.

	finalData := make([]models.DiscomPowerGeneration, len(results))
	for i, r := range results {
		var parsed time.Time
		if d, err := time.Parse("2006-01-02", r.ReportDate); err == nil {
			parsed = d
		}
		finalData[i] = models.DiscomPowerGeneration{
			Date:           parsed,
			EnergySourceID: r.EnergySourceID,
			GenerationKw:   r.GenerationKw,
			TimeOfDay:      r.TimeOfDay,
		}
		var source models.EnergySource
		if err := database.DB.First(&source, "id = ?", r.EnergySourceID).Error; err == nil {
			finalData[i].EnergySource = source
		}
	}
	resp.Data = finalData

	c.JSON(http.StatusOK, resp)
}

// GetAllDiscomConsumptionRecords godoc
// @Summary Get all DISCOM consumption records
// @Description Get a paginated list of aggregated consumption records for a DISCOM.
// @Tags discom
// @Param discom_id path string true "DISCOM ID"
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} PaginatedResponse
// @Failure 500 {object} map[string]interface{}
// @Router /discoms/{discom_id}/consumption-records [get]
func GetAllDiscomConsumptionRecords(c *gin.Context) {
	sourceID := c.Query("source_id")
	gridID := c.Query("grid_id")
	cpoID := c.Query("cpo_id")
	startDateStr := c.Query("start_date")
	endDateStr := c.Query("end_date")

	query := database.DB.Table("cpo_consumptions").
		Select("DATE(date) as report_date, cpo_location_id, energy_source_id, SUM(net_consumption) as net_consumption, SUM(ac_consumption) as ac_consumption, SUM(dc_consumption) as dc_consumption").
		Group("DATE(date), cpo_location_id, energy_source_id").
		Order("DATE(date) DESC")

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
		if parsedCpoId, err := strconv.ParseInt(cpoID, 10, 64); err == nil {
			query = query.Where("cpo_consumptions.cpo_location_id = ?", parsedCpoId)
		}
	}

	type AggregatedCon struct {
		ReportDate     string  `json:"report_date"`
		CPOLocationID  int64   `json:"cpo_location_id"`
		EnergySourceID string  `json:"energy_source_id"`
		NetConsumption float64 `json:"net_consumption"`
		ACConsumption  float64 `json:"ac_consumption"`
		DCConsumption  float64 `json:"dc_consumption"`
	}

	var results []AggregatedCon
	resp, err := Paginate(query, ParsePagination(c), &results)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Map back to models for frontend compatibility
	finalData := make([]models.CPOConsumption, len(results))
	for i, r := range results {
		var parsed time.Time
		if d, err := time.Parse("2006-01-02", r.ReportDate); err == nil {
			parsed = d
		}
		finalData[i] = models.CPOConsumption{
			Date:           parsed,
			CPOLocationID:  r.CPOLocationID,
			EnergySourceID: r.EnergySourceID,
			NetConsumption: r.NetConsumption,
			ACConsumption:  r.ACConsumption,
			DCConsumption:  r.DCConsumption,
		}
		var loc models.CPOLocation
		if err := database.DB.Preload("GridLocation").First(&loc, "id = ?", r.CPOLocationID).Error; err == nil {
			finalData[i].CPOLocation = loc
		}
		var source models.EnergySource
		if err := database.DB.First(&source, "id = ?", r.EnergySourceID).Error; err == nil {
			finalData[i].EnergySource = &source
		}
	}
	resp.Data = finalData

	c.JSON(http.StatusOK, resp)
}

// GetAllDiscomRevenueRecords godoc
// @Summary Get all DISCOM revenue records
// @Description Get a paginated list of aggregated revenue records for a DISCOM.
// @Tags discom
// @Param discom_id path string true "DISCOM ID"
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} PaginatedResponse
// @Failure 500 {object} map[string]interface{}
// @Router /discoms/{discom_id}/revenue-records [get]
func GetAllDiscomRevenueRecords(c *gin.Context) {
	sourceID := c.Query("source_id")
	startDateStr := c.Query("start_date")
	endDateStr := c.Query("end_date")

	type RevenueResult struct {
		ReportDate     string  `json:"report_date" gorm:"column:report_date"`
		CPOLocationID  int64   `json:"cpo_location_id"`
		CPOName        string  `json:"cpo_name"`
		GridLocationID string  `json:"grid_location_id"`
		GridName       string  `json:"grid_name"`
		Revenue        float64 `json:"revenue"`
	}
	var results []RevenueResult

	query := database.DB.Table("cpo_consumptions c").
		Select(`DATE(c.date) as report_date,
			c.cpo_location_id,
			loc.name as cpo_name,
			loc.grid_location_id as grid_location_id,
			g.name as grid_name,
			ROUND(COALESCE(SUM(c.net_consumption * t.base_price_per_kwh), 0), 2) as revenue`).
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

	query = query.Group("DATE(c.date), c.cpo_location_id, loc.name, loc.grid_location_id, g.name").
		Order("DATE(c.date) DESC")

	resp, err := Paginate(query, ParsePagination(c), &results)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// For frontend compatibility, we'll map report_date back to date field in the JSON response
	// or update the frontend to expect report_date.
	// To minimize changes, let's just use a map or an anonymous struct for the response data.
	type FinalRevenue struct {
		Date           string  `json:"date"`
		CPOLocationID  int64   `json:"cpo_location_id"`
		CPOName        string  `json:"cpo_name"`
		GridLocationID string  `json:"grid_location_id"`
		GridName       string  `json:"grid_name"`
		Revenue        float64 `json:"revenue"`
	}
	finalResults := make([]FinalRevenue, len(results))
	for i, r := range results {
		finalResults[i] = FinalRevenue{
			Date:           r.ReportDate,
			CPOLocationID:  r.CPOLocationID,
			CPOName:        r.CPOName,
			GridLocationID: r.GridLocationID,
			GridName:       r.GridName,
			Revenue:        r.Revenue,
		}
	}
	resp.Data = finalResults

	c.JSON(http.StatusOK, resp)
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

// GetAllDiscomDemandForecasts godoc
// @Summary Get all DISCOM demand forecast points
// @Description Get aggregated demand forecast points for each grid and CPO for a DISCOM.
// @Tags discom
// @Accept json
// @Produce json
// @Param discom_id path string true "DISCOM ID"
// @Param horizon_days query int false "Forecast horizon in days (default 90)"
// @Success 200 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /discoms/{discom_id}/demand-forecast-points [get]
func GetAllDiscomDemandForecasts(c *gin.Context) {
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

// GetAllDiscomCredits godoc
// @Summary Get all DISCOM credits
// @Description Get aggregated credits tied to ONDC, Battery, and Green for a DISCOM.
// @Tags discom
// @Accept json
// @Produce json
// @Param discom_id path string true "DISCOM ID"
// @Success 200 {array} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /discoms/{discom_id}/credit [get]
func GetAllDiscomCredits(c *gin.Context) {
	type CreditSummary struct {
		TransactionType string  `json:"transaction_type"`
		TotalAmount     float64 `json:"total_amount"`
	}

	var specificTypes = []string{"energy_credit", "battery_credit", "green_credit"}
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
