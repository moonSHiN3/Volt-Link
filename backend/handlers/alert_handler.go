package handlers

import (
	"net/http"
	"voltlink-backend/database"
	"voltlink-backend/models"

	"github.com/gin-gonic/gin"
)

func GetAlerts(c *gin.Context) {
	var alerts []models.Alert
	if err := database.DB.Order("timestamp desc").Find(&alerts).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, alerts)
}
