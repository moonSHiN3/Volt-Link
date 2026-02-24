package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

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

func DeleteVehicle(c *gin.Context) {
	id := c.Param("id")
	if err := database.DB.Delete(&models.Vehicle{}, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Vehicle deleted"})
}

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
