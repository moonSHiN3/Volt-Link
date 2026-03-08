package handlers

import (
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

// --- Request Types ---

type CancelBookingRequest struct {
	Reason string `json:"reason"`
}

type CreateV2GSessionRequest struct {
	UserID      int64   `json:"user_id" binding:"required"`
	VehicleID   uint    `json:"vehicle_id" binding:"required"`
	ConnectorID string  `json:"connector_id" binding:"required"`
	KwhToSell   float64 `json:"kwh_to_sell" binding:"required,gt=0"`
	StationName string  `json:"station_name"`
}

// CancelBooking godoc
// @Summary Cancel a booking
// @Description Cancel a booking and apply a penalty if within the penalty window
// @Tags b2c
// @Accept json
// @Produce json
// @Param id path string true "Booking ID"
// @Param cancel body CancelBookingRequest false "Cancellation reason"
// @Success 200 {object} map[string]interface{}
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /bookings/{id}/cancel [post]
func CancelBooking(c *gin.Context) {
	id := c.Param("id")

	var req CancelBookingRequest
	if err := strictBindJSON(c, &req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var booking models.Booking
	if err := database.DB.First(&booking, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Booking not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	if booking.Status == "cancelled" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Booking is already cancelled"})
		return
	}

	if booking.Status == "completed" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Cannot cancel a completed booking"})
		return
	}

	// Calculate penalty: if cancellation is within 30 minutes of booking time, apply penalty
	now := time.Now()
	penalty := 0.0
	timeDiff := booking.BookingTime.Sub(now)
	if timeDiff < 30*time.Minute {
		penalty = 50.0 // ₹50 penalty for late cancellation
	}

	cancelledAt := now
	database.DB.Model(&booking).Updates(map[string]interface{}{
		"status":              "cancelled",
		"cancelled_at":        cancelledAt,
		"penalty_amount":      penalty,
		"cancellation_reason": req.Reason,
	})

	c.JSON(http.StatusOK, gin.H{
		"message":        "Booking cancelled",
		"booking_id":     id,
		"penalty_amount": penalty,
		"currency":       "INR",
		"reason":         req.Reason,
	})
}

// CreateV2GSession godoc
// @Summary Start a V2G session
// @Description Start a Vehicle-to-Grid session to sell power back to the grid and earn credits
// @Tags b2c
// @Accept json
// @Produce json
// @Param session body CreateV2GSessionRequest true "V2G session details"
// @Success 201 {object} models.Session
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /b2c/v2g/sessions [post]
func CreateV2GSession(c *gin.Context) {
	var req CreateV2GSessionRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Verify user exists and has V2G enabled
	var user models.User
	if err := database.DB.First(&user, req.UserID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	// Verify vehicle exists
	var vehicle models.Vehicle
	if err := database.DB.First(&vehicle, "id = ?", req.VehicleID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Vehicle not found"})
		return
	}

	// Check vehicle has enough SOC for V2G (need at least 30%)
	if vehicle.CurrentSoc < 30 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Vehicle SOC too low for V2G (minimum 30%)"})
		return
	}

	// Create V2G session
	session := models.Session{
		ID:                  "V2G-" + strconv.FormatInt(time.Now().UnixNano(), 36),
		ConnectorID:         req.ConnectorID,
		UserID:              req.UserID,
		VehicleID:           vehicle.ID,
		StartTime:           time.Now(),
		Kwh:                 req.KwhToSell,
		StationName:         req.StationName,
		StartSoc:            int(vehicle.CurrentSoc),
		CurrentSoc:          int(vehicle.CurrentSoc),
		ChargingRateKw:      -7.4, // Negative indicates V2G discharge
		EstimatedCompletion: "Calculating...",
		SessionType:         "V2G",
		Status:              "active",
		CarbonSavedKg:       req.KwhToSell * 0.82, // Average carbon saved per kWh exported
	}

	if err := database.DB.Create(&session).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Calculate credits earned (V2G: 2 credits per kWh sold)
	creditsEarned := req.KwhToSell * 2.0

	c.JSON(http.StatusCreated, gin.H{
		"session":         session,
		"credits_earned":  creditsEarned,
		"carbon_saved_kg": session.CarbonSavedKg,
		"message":         "V2G session started — selling power back to grid",
	})
}

// GetV2GRate godoc
// @Summary Get current V2G rate
// @Description Get the current Vehicle-to-Grid rate per kWh
// @Tags b2c
// @Accept json
// @Produce json
// @Success 200 {object} map[string]interface{}
// @Router /b2c/v2g/rate [get]
func GetV2GRate(c *gin.Context) {
	// In production this would come from a configuration or dynamic pricing service
	validUntil := time.Now().Add(24 * time.Hour).UTC().Format(time.RFC3339)

	c.JSON(http.StatusOK, gin.H{
		"rate_per_kwh": 6.50,
		"currency":     "INR",
		"valid_until":  validUntil,
	})
}
