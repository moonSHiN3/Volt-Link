package handlers

import (
	"net/http"
	"voltlink-backend/database"
	"voltlink-backend/models"

	"github.com/gin-gonic/gin"
)

func GetAnalyticsCosts(c *gin.Context) {
	var costs []models.CostDataPoint
	if err := database.DB.Find(&costs).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, costs)
}

func GetAnalyticsUsage(c *gin.Context) {
	var usage []models.UsageDataPoint
	if err := database.DB.Find(&usage).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, usage)
}
