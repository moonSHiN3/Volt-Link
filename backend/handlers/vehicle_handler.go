package handlers

import (
	"fmt"
	"net/http"
	"strconv"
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
	query := database.DB.Model(&models.Vehicle{}).Preload("Driver")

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
	if err := database.DB.Preload("Driver").First(&vehicle, "id = ?", id).Error; err != nil {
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
// @Failure 409 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /vehicles [post]
func CreateVehicle(c *gin.Context) {
	var vehicle models.Vehicle
	if err := c.ShouldBindJSON(&vehicle); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if vehicle.DriverID != nil {
		if err := checkDriverNotAssigned(0, *vehicle.DriverID); err != nil {
			c.JSON(http.StatusConflict, gin.H{"error": err.Error()})
			return
		}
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
// @Failure 409 {object} map[string]string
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

	if input.DriverID != nil {
		if err := checkDriverNotAssigned(vehicle.ID, *input.DriverID); err != nil {
			c.JSON(http.StatusConflict, gin.H{"error": err.Error()})
			return
		}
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

// GetExtendedVehicle godoc
// @Summary Get Extended Vehicle View
// @Description Retrieve a specific vehicle with extended battery and location metrics
// @Tags vehicle
// @Accept json
// @Produce json
// @Param id path string true "Vehicle ID"
// @Success 200 {object} models.ExtendedVehicle
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /vehicles/{id}/extended [get]
func GetExtendedVehicle(c *gin.Context) {
	id := c.Param("id")

	var v models.Vehicle
	if err := database.DB.Preload("Driver").First(&v, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Vehicle not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	ev := models.ExtendedVehicle{
		ID:           fmt.Sprintf("%d", v.ID),
		FleetID:      v.FleetID,
		Type:         v.Type,
		LicensePlate: v.LicensePlate,
		Make:         v.Make,
		Model:        v.Model,
		CapacityKwh:  v.BatteryCapacityKwh,
		Efficiency:   v.EfficiencyKmPerKwh,
		Status:       v.Status,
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
			ID   int64  `json:"id"`
			Name string `json:"name"`
		}{ID: v.Driver.ID, Name: v.Driver.Name}
	}

	ev.LastUpdate = formatRelativeTime(v.UpdatedAt)

	c.JSON(http.StatusOK, gin.H{"data": ev})
}

// GetVehicleActiveSession godoc
// @Summary Get active session for a vehicle
// @Description Get the currently active charging session for a vehicle. Returns 404 if no active session.
// @Tags vehicle
// @Accept json
// @Produce json
// @Param id path string true "Vehicle ID"
// @Success 200 {object} handlers.SessionDetailResponse
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /vehicles/{id}/session [get]
func GetVehicleActiveSession(c *gin.Context) {
	idParam := c.Param("id")

	var vehicle models.Vehicle

	// If :id is numeric, treat it as vehicle ID; otherwise treat it as license plate.
	if vid, err := strconv.ParseUint(idParam, 10, 64); err == nil {
		if err := database.DB.First(&vehicle, "id = ?", uint(vid)).Error; err != nil {
			if err == gorm.ErrRecordNotFound {
				c.JSON(http.StatusNotFound, gin.H{"error": "Vehicle not found"})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
	} else {
		if err := database.DB.First(&vehicle, "license_plate = ?", idParam).Error; err != nil {
			if err == gorm.ErrRecordNotFound {
				c.JSON(http.StatusNotFound, gin.H{"error": "Vehicle not found"})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
	}

	var session models.Session
	if err := database.DB.Where("vehicle_id = ? AND status = ?", vehicle.ID, "active").
		First(&session).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "No active session for this vehicle"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	resp := ToSessionDetailResponse(&session)
	resp.LicensePlate = vehicle.LicensePlate

	c.JSON(http.StatusOK, resp)
}

// checkDriverNotAssigned verifies that the given driver is not already assigned to another vehicle.
// excludeVehicleID allows excluding the current vehicle when updating (pass 0 for create).
func checkDriverNotAssigned(excludeVehicleID uint, driverID int64) error {
	var existingVehicle models.Vehicle
	query := database.DB.Where("driver_id = ?", driverID)
	if excludeVehicleID > 0 {
		query = query.Where("id != ?", excludeVehicleID)
	}

	if err := query.First(&existingVehicle).Error; err == nil {
		return fmt.Errorf("driver is already assigned to vehicle %s (ID: %d)", existingVehicle.LicensePlate, existingVehicle.ID)
	}
	return nil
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
