package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

// CreateBookingRequest is the allowed body for POST /api/v1/bookings (only these fields accepted).
type CreateBookingRequest struct {
	UserID      int64     `json:"user_id" binding:"required"`
	VehicleID   uint      `json:"vehicle_id" binding:"required"`
	ConnectorID string    `json:"connector_id" binding:"required"`
	BookingTime time.Time `json:"booking_time" binding:"required"`
}

// UpdateBookingRequest is the allowed body for PUT /api/v1/bookings/:id (only these fields accepted).
type UpdateBookingRequest struct {
	BookingTime *time.Time `json:"booking_time"`
	Status      string     `json:"status"`
}

// BookingUserSummary is minimal user info for booking responses.
type BookingUserSummary struct {
	ID   int64  `json:"id"`
	Name string `json:"name"`
}

// BookingVehicleSummary is minimal vehicle info for booking responses.
type BookingVehicleSummary struct {
	ID           uint   `json:"id"`
	LicensePlate string `json:"license_plate"`
	Make         string `json:"make"`
	Model        string `json:"model"`
}

// BookingConnectorSummary is minimal connector info for booking responses.
type BookingConnectorSummary struct {
	ID            string  `json:"id"`
	ConnectorType string  `json:"connector_type"`
	PowerKw       float64 `json:"power_kw"`
}

// BookingResponse is the relevant booking details returned by GET booking(s) endpoints.
type BookingResponse struct {
	ID                 string                   `json:"id"`
	UserID             int64                    `json:"user_id"`
	VehicleID          uint                     `json:"vehicle_id"`
	ConnectorID        string                   `json:"connector_id"`
	BookingTime        time.Time                `json:"booking_time"`
	StationName        string                   `json:"station_name"`
	Status             string                   `json:"status"`
	CancelledAt        *time.Time               `json:"cancelled_at,omitempty"`
	MissedAt           *time.Time               `json:"missed_at,omitempty"`
	PenaltyAmount      float64                  `json:"penalty_amount"`
	CancellationReason string                   `json:"cancellation_reason,omitempty"`
	User               *BookingUserSummary      `json:"user,omitempty"`
	Vehicle            *BookingVehicleSummary   `json:"vehicle,omitempty"`
	Connector          *BookingConnectorSummary `json:"connector,omitempty"`
}

func bookingToResponse(b *models.Booking) BookingResponse {
	resp := BookingResponse{
		ID:                 b.ID,
		UserID:             b.UserID,
		VehicleID:          b.VehicleID,
		ConnectorID:        b.ConnectorID,
		StationName:        b.StationName,
		BookingTime:        b.BookingTime,
		Status:             b.Status,
		CancelledAt:        b.CancelledAt,
		MissedAt:           b.MissedAt,
		PenaltyAmount:      b.PenaltyAmount,
		CancellationReason: b.CancellationReason,
	}
	if b.User.ID != 0 {
		resp.User = &BookingUserSummary{ID: b.User.ID, Name: b.User.Name}
	}
	if b.Vehicle.ID != 0 {
		resp.Vehicle = &BookingVehicleSummary{
			ID:           b.Vehicle.ID,
			LicensePlate: b.Vehicle.LicensePlate,
			Make:         b.Vehicle.Make,
			Model:        b.Vehicle.Model,
		}
	}
	if b.Connector.ID != "" {
		resp.Connector = &BookingConnectorSummary{
			ID:            b.Connector.ID,
			ConnectorType: b.Connector.ConnectorType,
			PowerKw:       b.Connector.PowerKw,
		}
	}
	return resp
}

// strictBindJSON decodes the request body into v and returns 400 if unknown JSON keys are present.
func strictBindJSON(c *gin.Context, v interface{}) error {
	dec := json.NewDecoder(c.Request.Body)
	dec.DisallowUnknownFields()
	return dec.Decode(v)
}

// GetBooking godoc
// @Summary Get Booking by ID
// @Description Retrieve relevant booking details by ID (minimal user, vehicle, connector summary)
// @Tags bookings
// @Accept json
// @Produce json
// @Param id path string true "Booking ID"
// @Success 200 {object} BookingResponse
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
	c.JSON(http.StatusOK, bookingToResponse(&booking))
}

// CreateBooking godoc
// @Summary Create a Booking
// @Description Create a new booking
// @Tags bookings
// @Accept json
// @Produce json
// @Param booking body CreateBookingRequest true "Booking creation payload (user_id, vehicle_id, connector_id, booking_time)"
// @Success 201 {object} models.Booking
// @Failure 400 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /bookings [post]
func CreateBooking(c *gin.Context) {
	var req CreateBookingRequest
	if err := strictBindJSON(c, &req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if req.UserID == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "user_id is required"})
		return
	}
	if req.VehicleID == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "vehicle_id is required"})
		return
	}
	if req.ConnectorID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "connector_id is required"})
		return
	}
	if req.BookingTime.IsZero() {
		c.JSON(http.StatusBadRequest, gin.H{"error": "booking_time is required"})
		return
	}

	booking := models.Booking{
		ID:                 "BK-" + strconv.FormatInt(time.Now().UnixNano(), 36),
		UserID:             req.UserID,
		VehicleID:          req.VehicleID,
		ConnectorID:        req.ConnectorID,
		BookingTime:        req.BookingTime,
		Status:             "pending",
		PenaltyAmount:      0,
		CancellationReason: "",
		CancelledAt:        nil,
		MissedAt:           nil,
		StationName:        "", // Populated below
	}

	// Resolve station name from connector lineage
	var connector models.Connector
	if err := database.DB.Preload("EVSE").First(&connector, "id = ?", req.ConnectorID).Error; err == nil && connector.EVSEID != "" {
		var loc models.CPOLocation
		if err := database.DB.Where("id = (SELECT location_id FROM evses WHERE id = ?)", connector.EVSEID).First(&loc).Error; err == nil {
			booking.StationName = loc.Name
		}
	}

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
// @Tags bookings
// @Accept json
// @Produce json
// @Param id path string true "Booking ID"
// @Param booking body UpdateBookingRequest true "Allowed fields: booking_time, status (at least one required)"
// @Success 200 {object} models.Booking
// @Failure 400 {object} map[string]interface{}
// @Failure 404 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /bookings/{id} [put]
func UpdateBooking(c *gin.Context) {
	id := c.Param("id")

	var input UpdateBookingRequest
	if err := strictBindJSON(c, &input); err != nil {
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

	updates := map[string]interface{}{}
	if input.BookingTime != nil && !input.BookingTime.IsZero() {
		updates["booking_time"] = *input.BookingTime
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
// @Tags bookings
// @Accept json
// @Produce json
// @Param id path string true "Booking ID"
// @Success 200 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /bookings/{id} [delete]
func DeleteBooking(c *gin.Context) {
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

	if err := database.DB.Delete(&booking).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Booking deleted"})
}

// GetBookings godoc
// @Summary List bookings
// @Description Get a paginated list of bookings with relevant details only. Use query params to filter by user_id and/or status.
// @Tags bookings
// @Accept json
// @Produce json
// @Param user_id query string false "Filter by user ID (omit for all bookings)"
// @Param status query string false "Filter by status (e.g., pending, active, completed)"
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} PaginatedResponse
// @Failure 500 {object} map[string]interface{}
// @Router /bookings [get]
func GetBookings(c *gin.Context) {
	var bookings []models.Booking
	query := database.DB.Model(&models.Booking{}).Preload("User").Preload("Vehicle").Preload("Connector")

	if userID := c.Query("user_id"); userID != "" {
		query = query.Where("user_id = ?", userID)
	}
	if status := c.Query("status"); status != "" {
		query = query.Where("status = ?", status)
	}

	resp, err := Paginate(query, ParsePagination(c), &bookings)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	out := make([]BookingResponse, 0, len(bookings))
	for i := range bookings {
		out = append(out, bookingToResponse(&bookings[i]))
	}
	resp.Data = out
	c.JSON(http.StatusOK, resp)
}

// GetUserComplianceLogs godoc
// @Summary Get compliance logs for a user
// @Description Retrieve driver compliance logs for a specific user by their ID
// @Tags users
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
