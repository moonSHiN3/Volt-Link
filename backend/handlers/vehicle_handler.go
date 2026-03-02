package handlers

import (
	"fmt"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

// GetVehicles godoc
// @Summary List vehicles
// @Description Get a list of vehicles, optionally filtered by status
// @Tags vehicle
// @Accept json
// @Produce json
// @Param status query string false "Filter by status"
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} PaginatedResponse
// @Failure 500 {object} map[string]string
// @Router /vehicles [get]
func GetVehicles(c *gin.Context) {
	var vehicles []models.Vehicle
	query := database.DB.Model(&models.Vehicle{})

	if status := c.Query("status"); status != "" {
		query = query.Where("status = ?", status)
	}

	resp, err := Paginate(query, ParsePagination(c), &vehicles)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, resp)
}

// GetVehicle godoc
// @Summary Get a vehicle
// @Description Get a single vehicle by ID
// @Tags vehicle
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
// @Tags vehicle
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
// @Tags vehicle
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
// @Tags vehicle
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

// GetExtendedVehicles godoc
// @Summary Get Extended Vehicle View
// @Description Retrieve a list of vehicles with extended battery and location metrics
// @Tags vehicle
// @Accept json
// @Produce json
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} PaginatedResponse
// @Failure 500 {object} map[string]string
// @Router /vehicles/extended [get]
func GetExtendedVehicles(c *gin.Context) {
	var dbVehicles []models.Vehicle
	query := database.DB.Model(&models.Vehicle{}).Preload("Driver")

	resp, err := Paginate(query, ParsePagination(c), &dbVehicles)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	extended := make([]models.ExtendedVehicle, 0)
	for _, v := range dbVehicles {
		ev := models.ExtendedVehicle{
			ID:     v.ID,
			Type:   v.Type,
			Status: v.Status,
		}

		// Battery status logic
		soc := int(v.CurrentSoc)
		ev.Battery.Percentage = soc
		if soc <= 20 {
			ev.Battery.Status = "critical"
		} else if soc <= 40 {
			ev.Battery.Status = "low"
		} else {
			ev.Battery.Status = "healthy"
		}

		if v.LastLocationUpdate != nil {
			ev.Battery.LastCharged = formatRelativeTime(*v.LastLocationUpdate)
		} else {
			ev.Battery.LastCharged = "Unknown"
		}

		// Range estimation (basic)
		ev.Range.Estimated = int(v.CurrentSoc * v.BatteryCapacityKwh * v.EfficiencyKmPerKwh / 100)
		ev.Range.Unit = "km"

		// Location
		ev.Location.Zone = v.Zone
		ev.Location.Coordinates.Lat = v.Latitude
		ev.Location.Coordinates.Lng = v.Longitude

		// Driver
		if v.Driver != nil {
			ev.Driver = &struct {
				Name string `json:"name"`
			}{Name: v.Driver.Name}
		}

		ev.LastUpdate = formatRelativeTime(v.UpdatedAt)

		extended = append(extended, ev)
	}

	resp.Data = extended
	c.JSON(http.StatusOK, resp)
}

func formatRelativeTime(t time.Time) string {
	diff := time.Since(t)
	if diff.Hours() > 24 {
		return fmt.Sprintf("%dd ago", int(diff.Hours()/24))
	}
	if diff.Hours() >= 1 {
		return fmt.Sprintf("%dh ago", int(diff.Hours()))
	}
	if diff.Minutes() >= 1 {
		return fmt.Sprintf("%dm ago", int(diff.Minutes()))
	}
	return "Just now"
}
