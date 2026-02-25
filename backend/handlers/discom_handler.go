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
// @Success 200 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /discom/dashboard [get]
func GetDiscomDashboard(c *gin.Context) {
	// For landing, we typically need today's aggregates.
	// Since we're mock-driven or DB-driven, we just sum up generation and consumption for "today"
	now := time.Now()
	startOfDay := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())

	var totalGenKw float64
	database.DB.Model(&models.DiscomPowerGeneration{}).Where("date >= ?", startOfDay).Select("COALESCE(SUM(generation_kw), 0)").Scan(&totalGenKw)

	var totalConKw float64
	database.DB.Model(&models.CPOConsumption{}).Where("date >= ?", startOfDay).Select("COALESCE(SUM(net_consumption), 0)").Scan(&totalConKw)

	c.JSON(http.StatusOK, gin.H{
		"total_generation_kw":  totalGenKw,
		"total_consumption_kw": totalConKw,
		"date":                 startOfDay,
	})
}

// GetDiscomPowerGeneration godoc
// @Summary Get DISCOM Power Generation
// @Description Gives power generation by source & time-to-grid metrics
// @Tags discom
// @Accept json
// @Produce json
// @Success 200 {array} models.DiscomPowerGeneration
// @Failure 500 {object} map[string]interface{}
// @Router /discom/power-generation [get]
func GetDiscomPowerGeneration(c *gin.Context) {
	var generations []models.DiscomPowerGeneration
	if err := database.DB.Preload("EnergySource").Order("date DESC").Find(&generations).Error; err != nil {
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
// @Success 200 {array} models.CPOConsumption
// @Failure 500 {object} map[string]interface{}
// @Router /discom/consumption [get]
func GetDiscomConsumption(c *gin.Context) {
	var consumption []models.CPOConsumption
	if err := database.DB.Preload("CPOLocation").Order("date DESC").Find(&consumption).Error; err != nil {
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
// @Success 200 {array} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /discom/revenue [get]
func GetDiscomRevenue(c *gin.Context) {
	// Discom Revenue can be determined by CPOConsumption * GridTariff, or simply mock an aggregation here.
	// We will simulate it by querying CPOConsumption and doing a basic calculation for simplicity.
	type RevenueResult struct {
		Date          time.Time `json:"date"`
		CPOLocationID int64     `json:"cpo_location_id"`
		Revenue       float64   `json:"revenue"`
	}
	var results []RevenueResult

	// Using a static assumed grid rate of 6.5 INR per KwH to calculate revenue for the mock feature
	database.DB.Model(&models.CPOConsumption{}).
		Select("date, cpo_location_id, (net_consumption * 6.5) as revenue").
		Order("date DESC").
		Scan(&results)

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
