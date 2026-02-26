package handlers

import (
	"net/http"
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
// @Param start_date query string false "Start Date (YYYY-MM-DD)"
// @Param end_date query string false "End Date (YYYY-MM-DD)"
// @Success 200 {array} models.CPOConsumption
// @Failure 500 {object} map[string]interface{}
// @Router /discom/consumption [get]
func GetDiscomConsumption(c *gin.Context) {
	sourceID := c.Query("source_id")
	startDateStr := c.Query("start_date")
	endDateStr := c.Query("end_date")

	query := database.DB.Preload("CPOLocation").Preload("EnergySource").Order("date DESC")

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
		Date          time.Time `json:"date"`
		CPOLocationID int64     `json:"cpo_location_id"`
		CPOName       string    `json:"cpo_name"`
		Revenue       float64   `json:"revenue"`
	}
	var results []RevenueResult

	query := database.DB.Table("cpo_consumptions c").
		Select("c.date, c.cpo_location_id, loc.name as cpo_name, ROUND(COALESCE(SUM(c.net_consumption * t.base_price_per_kwh), 0)::numeric, 2) as revenue").
		Joins("JOIN cpo_locations loc ON c.cpo_location_id = loc.id").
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

	err := query.Group("c.date, c.cpo_location_id, loc.name").
		Order("c.date DESC").
		Scan(&results).Error

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, results)
}

// GetDiscomDemandForecast godoc
// @Summary Get DISCOM Demand Forecast
// @Description Gives forecasted demand data
// @Tags discom
// @Accept json
// @Produce json
// @Success 200 {array} models.DiscomDemandForecast
// @Failure 500 {object} map[string]interface{}
// @Router /discom/demand-forecast [get]
func GetDiscomDemandForecast(c *gin.Context) {
	var forecasts []models.DiscomDemandForecast
	if err := database.DB.Preload("GridLocation").Order("date ASC").Find(&forecasts).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, forecasts)
}

// GetDiscomLoadDrillDown godoc
// @Summary Get DISCOM Load Drill Down
// @Description Gives load by location and time-of-day
// @Tags discom
// @Accept json
// @Produce json
// @Success 200 {array} models.DiscomHourlyLoad
// @Failure 500 {object} map[string]interface{}
// @Router /discom/load-drill-down [get]
func GetDiscomLoadDrillDown(c *gin.Context) {
	var loads []models.DiscomHourlyLoad
	if err := database.DB.Preload("GridLocation").Order("date DESC, hour ASC").Find(&loads).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, loads)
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

	var specificTypes = []string{"v2g_credit", "ondc_credit", "battery_credit", "green_credit"}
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
