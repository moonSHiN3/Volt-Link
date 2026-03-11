package handlers

import (
	"net/http"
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

// CancelBooking godoc
// @Summary Cancel a booking
// @Description Cancel a booking and apply a penalty if within the penalty window
// @Tags bookings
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
