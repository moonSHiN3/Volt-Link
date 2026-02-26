package handlers

import (
	"net/http"
	"voltlink-backend/database"
	"voltlink-backend/models"

	"github.com/gin-gonic/gin"
)

// GetAlerts godoc
// @Summary Get alerts
// @Description Get alerts
// @Tags alerts
// @Accept json
// @Produce json
// @Param fleet_id query string false "Fleet ID to filter by"
// @Success 200 {array} models.Alert
// @Failure 500 {object} map[string]string
// @Router /alerts [get]
func GetAlerts(c *gin.Context) {
	fleetID := c.Query("fleet_id")
	var alerts []models.Alert
	query := database.DB.Order("timestamp desc")
	if fleetID != "" {
		query = query.Where("fleet_id = ?", fleetID)
	}

	if err := query.Find(&alerts).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, alerts)
}
