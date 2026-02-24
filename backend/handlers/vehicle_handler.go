package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

// GetVehicles godoc
// @Summary List vehicles
// @Description Get a list of vehicles, optionally filtered by status or fleet_id
// @Tags vehicles
// @Accept json
// @Produce json
// @Param status query string false "Filter by status"
// @Param fleet_id query string false "Filter by fleet ID"
// @Success 200 {array} models.Vehicle
// @Failure 500 {object} map[string]string
// @Router /vehicles [get]
func GetVehicles(c *gin.Context) {
	var vehicles []models.Vehicle
	query := database.DB

	if status := c.Query("status"); status != "" {
		query = query.Where("status = ?", status)
	}
	if fleetId := c.Query("fleet_id"); fleetId != "" {
		query = query.Where("fleet_id = ?", fleetId)
	}

	if err := query.Find(&vehicles).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, vehicles)
}

// GetVehicle godoc
// @Summary Get a vehicle
// @Description Get a single vehicle by ID
// @Tags vehicles
// @Accept json
// @Produce json
// @Param id path string true "Vehicle ID"
// @Success 200 {object} models.Vehicle
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /vehicles/{id} [get]
func GetVehicle(c *gin.Context) {
	id := c.Param("id")

	var vehicle models.Vehicle
	if err := database.DB.First(&vehicle, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Vehicle not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, vehicle)
}

// CreateVehicle godoc
// @Summary Create a vehicle
// @Description Create a new vehicle
// @Tags vehicles
// @Accept json
// @Produce json
// @Param vehicle body models.Vehicle true "Vehicle object"
// @Success 201 {object} models.Vehicle
// @Failure 400 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /vehicles [post]
func CreateVehicle(c *gin.Context) {
	var vehicle models.Vehicle
	if err := c.ShouldBindJSON(&vehicle); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := database.DB.Create(&vehicle).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, vehicle)
}

// UpdateVehicle godoc
// @Summary Update a vehicle
// @Description Update an existing vehicle by ID
// @Tags vehicles
// @Accept json
// @Produce json
// @Param id path string true "Vehicle ID"
// @Param vehicle body models.Vehicle true "Updated vehicle object"
// @Success 200 {object} models.Vehicle
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /vehicles/{id} [put]
func UpdateVehicle(c *gin.Context) {
	id := c.Param("id")

	var vehicle models.Vehicle
	if err := database.DB.First(&vehicle, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Vehicle not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	var input models.Vehicle
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	database.DB.Model(&vehicle).Updates(input)
	c.JSON(http.StatusOK, vehicle)
}

// DeleteVehicle godoc
// @Summary Delete a vehicle
// @Description Delete a vehicle by ID
// @Tags vehicles
// @Accept json
// @Produce json
// @Param id path string true "Vehicle ID"
// @Success 200 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /vehicles/{id} [delete]
func DeleteVehicle(c *gin.Context) {
	id := c.Param("id")
	if err := database.DB.Delete(&models.Vehicle{}, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Vehicle deleted"})
}

// GetVehicleRecommendations godoc
// @Summary Get vehicle recommendations
// @Description Get AI recommendations for a vehicle
// @Tags vehicles
// @Accept json
// @Produce json
// @Param id path string true "Vehicle ID"
// @Success 200 {array} map[string]interface{}
// @Failure 500 {object} map[string]string
// @Router /vehicles/{id}/recommendations [get]
func GetVehicleRecommendations(c *gin.Context) {
	vehicleId := c.Param("id")

	var recs []models.AIRecommendation
	if err := database.DB.Where("vehicle_id = ?", vehicleId).Preload("EVSE").Find(&recs).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	type RecResponse struct {
		models.AIRecommendation
		StationName string `json:"station_name"`
		StationID   string `json:"station_id"`
	}

	var response []RecResponse
	for _, rec := range recs {
		r := RecResponse{AIRecommendation: rec}
		if rec.EVSE != nil {
			var cpoLoc models.CPOLocation
			if err := database.DB.First(&cpoLoc, "id = ?", rec.EVSE.LocationID).Error; err == nil {
				r.StationName = cpoLoc.Name
				r.StationID = "STN" + rec.EVSE.LocationID
			}
		}
		response = append(response, r)
	}

	c.JSON(http.StatusOK, response)
}
