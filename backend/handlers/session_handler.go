package handlers

import (
	"fmt"
	"math"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

// --- Request / Response Types ---

type CreateSessionRequest struct {
	BookingID   string `json:"booking_id"`
	ConnectorID string `json:"connector_id" binding:"required"`
	VehicleID   uint   `json:"vehicle_id" binding:"required"`
	UserID      int64  `json:"user_id" binding:"required"`
	SessionType string `json:"session_type"` // CHARGING or V2G, defaults to CHARGING
	StartSoc    int    `json:"start_soc"`
}

// CreateSession godoc
// @Summary Start a charging session
// @Description Create a new charging session, optionally linked to a booking
// @Tags sessions
// @Accept json
// @Produce json
// @Param session body CreateSessionRequest true "Session details"
// @Success 201 {object} models.Session
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /sessions [post]
func CreateSession(c *gin.Context) {
	var req CreateSessionRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Verify vehicle exists
	var vehicle models.Vehicle
	if err := database.DB.First(&vehicle, "id = ?", req.VehicleID).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Vehicle not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Verify connector exists
	var connector models.Connector
	if err := database.DB.Preload("EVSE").First(&connector, "id = ?", req.ConnectorID).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Connector not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Resolve station name from connector → EVSE → Location
	stationName := ""
	if connector.EVSEID != "" {
		var loc models.CPOLocation
		if err := database.DB.Where("id = (SELECT location_id FROM evses WHERE id = ?)", connector.EVSEID).First(&loc).Error; err == nil {
			stationName = loc.Name
		}
	}

	sessionType := req.SessionType
	if sessionType == "" {
		sessionType = "CHARGING"
	}

	startSoc := req.StartSoc
	if startSoc == 0 {
		startSoc = int(vehicle.CurrentSoc)
	}

	// Derive fleet_id from the vehicle
	fleetID := ""
	if vehicle.FleetID != "" {
		fleetID = vehicle.FleetID
	}

	session := models.Session{
		ID:                  fmt.Sprintf("SES-%d", time.Now().UnixNano()),
		BookingID:           req.BookingID,
		ConnectorID:         req.ConnectorID,
		UserID:              req.UserID,
		FleetID:             fleetID,
		VehicleID:           vehicle.ID,
		StartTime:           time.Now(),
		Kwh:                 0,
		TotalCost:           0,
		StationName:         stationName,
		StartSoc:            startSoc,
		CurrentSoc:          startSoc,
		ChargingRateKw:      connector.PowerKw,
		EstimatedCompletion: "Calculating...",
		SessionType:         sessionType,
		Status:              "active",
		CarbonSavedKg:       0,
	}

	if err := database.DB.Create(&session).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Reload with preloads
	database.DB.Preload("Vehicle").Preload("Connector").Preload("Booking").First(&session, "id = ?", session.ID)

	c.JSON(http.StatusCreated, session)
}

// StopSession godoc
// @Summary Stop a charging session
// @Description Stop an active charging session by setting status to completed and calculating final values
// @Tags sessions
// @Accept json
// @Produce json
// @Param id path string true "Session ID"
// @Success 200 {object} models.Session
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /sessions/{id}/stop [patch]
func StopSession(c *gin.Context) {
	id := c.Param("id")

	var session models.Session
	if err := database.DB.Preload("Vehicle").Preload("Connector").First(&session, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	if session.Status != "active" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Session is not active"})
		return
	}

	now := time.Now()
	durationHours := now.Sub(session.StartTime).Hours()

	// Calculate energy delivered based on charging rate and duration
	kwh := math.Abs(session.ChargingRateKw) * durationHours
	kwh = math.Round(kwh*100) / 100

	// Calculate cost (use a default rate of ₹12/kWh if tariff not available)
	pricePerKwh := 12.0
	if session.Connector != nil && session.Connector.Tariff != nil {
		pricePerKwh = session.Connector.Tariff.BasePricePerKwh
	}
	totalCost := math.Round(kwh*pricePerKwh*100) / 100

	// Calculate carbon saved (0.82 kg CO₂ per kWh of green energy)
	carbonSaved := math.Round(kwh*0.82*100) / 100

	// Estimate final SOC
	finalSoc := session.StartSoc
	if session.Vehicle != nil && session.Vehicle.BatteryCapacityKwh > 0 {
		socGain := int((kwh / session.Vehicle.BatteryCapacityKwh) * 100)
		if session.SessionType == "V2G" {
			finalSoc = session.StartSoc - socGain
			if finalSoc < 0 {
				finalSoc = 0
			}
		} else {
			finalSoc = session.StartSoc + socGain
			if finalSoc > 100 {
				finalSoc = 100
			}
		}
	}

	database.DB.Model(&session).Updates(map[string]interface{}{
		"status":          "completed",
		"end_time":        now,
		"kwh":             kwh,
		"total_cost":      totalCost,
		"carbon_saved_kg": carbonSaved,
		"current_soc":     finalSoc,
	})

	// Reload with preloads
	database.DB.Preload("Vehicle").Preload("Connector").Preload("Booking").First(&session, "id = ?", id)

	c.JSON(http.StatusOK, session)
}
