package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

// GetBooking godoc
// @Summary Get Booking by ID
// @Description Retrieve a specific booking by its ID
// @Tags b2c
// @Accept json
// @Produce json
// @Param id path string true "Booking ID"
// @Success 200 {object} models.Booking
// @Failure 404 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /bookings/{id} [get]
func GetBooking(c *gin.Context) {
	id := c.Param("id")

	var booking models.Booking
	if err := database.DB.Preload("User").Preload("Vehicle").Preload("Connector").First(&booking, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Booking not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, booking)
}

// CreateBooking godoc
// @Summary Create a Booking
// @Description Create a new booking
// @Tags b2c
// @Accept json
// @Produce json
// @Param booking body models.Booking true "Booking object"
// @Success 201 {object} models.Booking
// @Failure 400 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /bookings [post]
func CreateBooking(c *gin.Context) {
	var booking models.Booking
	if err := c.ShouldBindJSON(&booking); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Server-controlled fields
	booking.ID = ""
	booking.Status = "pending"
	booking.PenaltyAmount = 0
	booking.CancellationReason = ""
	booking.CancelledAt = nil
	booking.MissedAt = nil

	if err := database.DB.Create(&booking).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Reload with station details for the response
	database.DB.Preload("User").Preload("Vehicle").Preload("Connector.EVSE").Preload("Connector.Tariff").First(&booking, "id = ?", booking.ID)

	c.JSON(http.StatusCreated, booking)
}

// UpdateBooking godoc
// @Summary Update a Booking
// @Description Update an existing booking by ID
// @Tags b2c
// @Accept json
// @Produce json
// @Param id path string true "Booking ID"
// @Param booking body models.Booking true "Updated Booking object"
// @Success 200 {object} models.Booking
// @Failure 400 {object} map[string]interface{}
// @Failure 404 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /bookings/{id} [put]
func UpdateBooking(c *gin.Context) {
	id := c.Param("id")

	var booking models.Booking
	if err := database.DB.First(&booking, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Booking not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	var input models.Booking
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	updates := map[string]interface{}{}
	if !input.BookingTime.IsZero() {
		updates["booking_time"] = input.BookingTime
	}
	if input.Status != "" {
		// Guard business-critical statuses; use CancelBooking or completion flows instead.
		if input.Status == "cancelled" || input.Status == "completed" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "status cannot be set to cancelled or completed via update; use dedicated endpoints"})
			return
		}
		updates["status"] = input.Status
	}

	if len(updates) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "no fields to update"})
		return
	}

	if err := database.DB.Model(&booking).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, booking)
}

// DeleteBooking godoc
// @Summary Delete a Booking
// @Description Delete a specific booking by ID
// @Tags b2c
// @Accept json
// @Produce json
// @Param id path string true "Booking ID"
// @Success 200 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /bookings/{id} [delete]
func DeleteBooking(c *gin.Context) {
	id := c.Param("id")
	if err := database.DB.Delete(&models.Booking{}, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Booking deleted"})
}

// GetUserBookings godoc
// @Summary Get bookings for a user
// @Description Retrieve bookings for a specific user by their ID
// @Tags b2c
// @Accept json
// @Produce json
// @Param id path string true "User ID"
// @Param status query string false "Filter by Status"
// @Success 200 {array} models.Booking
// @Failure 500 {object} map[string]interface{}
// @Router /users/{id}/bookings [get]
func GetUserBookings(c *gin.Context) {
	userID := c.Param("id")

	var bookings []models.Booking
	query := database.DB.Where("user_id = ?", userID)

	if status := c.Query("status"); status != "" {
		query = query.Where("status = ?", status)
	}

	if err := query.Find(&bookings).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, bookings)
}

// GetBookings godoc
// @Summary List bookings
// @Description Get a paginated list of bookings with optional status filter
// @Tags bookings
// @Accept json
// @Produce json
// @Param status query string false "Filter by status (e.g., pending, active, completed)"
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} PaginatedResponse
// @Failure 500 {object} map[string]interface{}
// @Router /bookings [get]
func GetBookings(c *gin.Context) {
	var bookings []models.Booking
	query := database.DB.Model(&models.Booking{})

	if status := c.Query("status"); status != "" {
		query = query.Where("status = ?", status)
	}

	resp, err := Paginate(query, ParsePagination(c), &bookings)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, resp)
}

// GetUserComplianceLogs godoc
// @Summary Get compliance logs for a user
// @Description Retrieve driver compliance logs for a specific user by their ID
// @Tags compliance
// @Accept json
// @Produce json
// @Param id path string true "User ID"
// @Success 200 {array} models.DriverComplianceLog
// @Failure 500 {object} map[string]interface{}
// @Router /users/{id}/compliance-logs [get]
func GetUserComplianceLogs(c *gin.Context) {
	userID := c.Param("id")

	var logs []models.DriverComplianceLog
	if err := database.DB.Preload("User").Preload("Vehicle").
		Where("user_id = ?", userID).
		Order("created_at DESC").
		Find(&logs).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, logs)
}
