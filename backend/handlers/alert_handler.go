package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"voltlink-backend/database"
	"voltlink-backend/models"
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

// MarkAlertRead godoc
// @Summary Mark alert as read
// @Description Mark a single alert as read
// @Tags alerts
// @Accept json
// @Produce json
// @Param id path string true "Alert ID"
// @Success 200 {object} map[string]interface{}
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /alerts/{id}/read [patch]
func MarkAlertRead(c *gin.Context) {
	id := c.Param("id")

	result := database.DB.Model(&models.Alert{}).Where("id = ?", id).Update("is_read", true)
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error()})
		return
	}
	if result.RowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "alert not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"status": "ok"})
}

// MarkAllAlertsRead godoc
// @Summary Mark all alerts as read
// @Description Mark all alerts as read, optionally filtered by fleet_id
// @Tags alerts
// @Accept json
// @Produce json
// @Param fleet_id query string false "Fleet ID to filter by"
// @Success 200 {object} map[string]interface{}
// @Failure 500 {object} map[string]string
// @Router /alerts/read-all [patch]
func MarkAllAlertsRead(c *gin.Context) {
	fleetID := c.Query("fleet_id")

	query := database.DB.Model(&models.Alert{}).Where("is_read = ?", false)
	if fleetID != "" {
		query = query.Where("fleet_id = ?", fleetID)
	}

	result := query.Update("is_read", true)
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": result.Error.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"updated": result.RowsAffected})
}
