package handlers

import (
	"net/http"
	"voltlink-backend/database"
	"voltlink-backend/models"

	"github.com/gin-gonic/gin"
)

// GetAnalyticsCosts godoc
// @Summary Get analytics costs
// @Description Get cost analytics data
// @Tags analytics
// @Accept json
// @Produce json
// @Param fleet_id query string false "Fleet ID to filter by"
// @Success 200 {array} models.CostDataPoint
// @Failure 500 {object} map[string]string
// @Router /analytics/costs [get]
func GetAnalyticsCosts(c *gin.Context) {
	fleetID := c.Query("fleet_id")
	var costs []models.CostDataPoint
	query := database.DB
	if fleetID != "" {
		query = query.Where("fleet_id = ?", fleetID)
	}

	if err := query.Find(&costs).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, costs)
}

// GetAnalyticsUsage godoc
// @Summary Get analytics usage
// @Description Get usage analytics data
// @Tags analytics
// @Accept json
// @Produce json
// @Param fleet_id query string false "Fleet ID to filter by"
// @Success 200 {array} models.UsageDataPoint
// @Failure 500 {object} map[string]string
// @Router /analytics/usage [get]
func GetAnalyticsUsage(c *gin.Context) {
	fleetID := c.Query("fleet_id")
	var usage []models.UsageDataPoint
	query := database.DB
	if fleetID != "" {
		query = query.Where("fleet_id = ?", fleetID)
	}

	if err := query.Find(&usage).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, usage)
}
