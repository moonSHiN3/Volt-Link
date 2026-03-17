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
	SessionType string `json:"session_type"` // CHARGING, defaults to CHARGING
}

// SessionDetailResponse is the minimal session payload for the user: charging stats,
// status, and a small amount of contextual information for the UI.
type SessionDetailResponse struct {
	ID                  string  `json:"id"`
	StationName         string  `json:"station_name"`
	ConnectorID         string  `json:"connector_id"`
	Status              string  `json:"status"`
	IsLive              bool    `json:"is_live"`
	Kwh                 float64 `json:"kwh"`
	TotalCost           float64 `json:"total_cost"`
	ElapsedSeconds      int64   `json:"elapsed_seconds"`
	EstimatedCompletion string  `json:"estimated_completion"`
	LicensePlate        string  `json:"license_plate,omitempty"`
}

func ToSessionDetailResponse(s *models.Session) SessionDetailResponse {
	var elapsed int64
	if s.Status == "active" {
		elapsed = int64(time.Since(s.StartTime).Seconds())
	} else if s.EndTime != nil {
		elapsed = int64(s.EndTime.Sub(s.StartTime).Seconds())
	}
	return SessionDetailResponse{
		ID:                  s.ID,
		StationName:         s.StationName,
		ConnectorID:         s.ConnectorID,
		Status:              s.Status,
		IsLive:              s.Status == "active",
		Kwh:                 s.Kwh,
		TotalCost:           s.TotalCost,
		ElapsedSeconds:      elapsed,
		EstimatedCompletion: s.EstimatedCompletion,
	}
}

// CreateSession godoc
// @Summary Start a charging session
// @Description Create a new charging session, optionally linked to a booking. Returns a slim session payload (charging stats and status only).
// @Tags sessions
// @Accept json
// @Produce json
// @Param session body CreateSessionRequest true "Session details"
// @Success 201 {object} handlers.SessionDetailResponse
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

	// Synchronize booking status if linked
	if req.BookingID != "" {
		database.DB.Model(&models.Booking{}).Where("id = ?", req.BookingID).Update("status", "active")
	}

	c.JSON(http.StatusCreated, ToSessionDetailResponse(&session))
}

// GetSessionByBookingID returns the session linked to a booking, or 404 if none.
func GetSessionByBookingID(c *gin.Context) {
	bookingID := c.Param("id")
	var booking models.Booking
	if err := database.DB.First(&booking, "id = ?", bookingID).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Booking not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	var session models.Session
	if err := database.DB.Where("booking_id = ?", bookingID).First(&session).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "No session for this booking"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, ToSessionDetailResponse(&session))
}

// GetSessions godoc
// @Summary List sessions
// @Description Get a paginated list of sessions with optional status and booked_only filter
// @Tags sessions
// @Accept json
// @Produce json
// @Param status query string false "Filter by status (e.g., active, completed)"
// @Param vehicle_id query string false "Filter by vehicle ID"
// @Param booked_only query bool false "If true, only return sessions linked to a booking"
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} PaginatedResponse
// @Failure 500 {object} map[string]string
// @Router /sessions [get]
func GetSessions(c *gin.Context) {
	var sessions []models.Session
	query := database.DB.Model(&models.Session{})

	if status := c.Query("status"); status != "" {
		query = query.Where("status = ?", status)
	}
	if vehicleID := c.Query("vehicle_id"); vehicleID != "" {
		query = query.Where("vehicle_id = ?", vehicleID)
	}
	if c.Query("booked_only") == "true" {
		query = query.Where("booking_id IS NOT NULL AND booking_id != ''")
	}

	resp, err := Paginate(query, ParsePagination(c), &sessions)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Convert to slim session detail responses for the list payload as well.
	out := make([]SessionDetailResponse, 0, len(sessions))
	for i := range sessions {
		out = append(out, ToSessionDetailResponse(&sessions[i]))
	}
	resp.Data = out

	c.JSON(http.StatusOK, resp)
}

// GetSession godoc
// @Summary Get a session
// @Description Get a single session by ID with computed elapsed_seconds and is_live
// @Tags sessions
// @Accept json
// @Produce json
// @Param id path string true "Session ID"
// @Success 200 {object} handlers.SessionDetailResponse
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /sessions/{id} [get]
func GetSession(c *gin.Context) {
	id := c.Param("id")

	var session models.Session
	if err := database.DB.First(&session, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, ToSessionDetailResponse(&session))
}

// StopSession godoc
// @Summary Stop a charging session
// @Description Stop an active charging session by setting status to completed and calculating final values
// @Tags sessions
// @Accept json
// @Produce json
// @Param id path string true "Session ID"
// @Success 200 {object} handlers.SessionDetailResponse
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /sessions/{id}/stop [patch]
func StopSession(c *gin.Context) {
	id := c.Param("id")

	var session models.Session
	if err := database.DB.Preload("Vehicle").Preload("Connector.EVSE.EnergySource").First(&session, "id = ?", id).Error; err != nil {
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

	// Get energy source for carbon calculation
	var energySource *models.EnergySource
	var energySourceID string
	if session.Connector != nil && session.Connector.EVSE.EnergySource != nil {
		energySource = session.Connector.EVSE.EnergySource
		energySourceID = energySource.ID
	}

	// Calculate carbon saved based on energy source
	carbonSaved := 0.0
	if energySource != nil {
		gridCarbonIntensity := 0.82
		carbonSaved = kwh * (gridCarbonIntensity - energySource.CarbonIntensity)
		if carbonSaved < 0 {
			carbonSaved = 0
		}
	} else {
		carbonSaved = kwh * 0.82
	}
	carbonSaved = math.Round(carbonSaved*100) / 100

	// Calculate credits earned (1 credit per kWh, bonus for renewable)
	creditsEarned := kwh
	if energySource != nil && energySource.Category == "renewable" {
		creditsEarned = kwh * 1.5
	}
	creditsEarned = math.Round(creditsEarned*100) / 100

	database.DB.Model(&session).Updates(map[string]interface{}{
		"status":          "completed",
		"end_time":        now,
		"kwh":             kwh,
		"total_cost":      totalCost,
		"carbon_saved_kg": carbonSaved,
		"credits_earned":  creditsEarned,
	})

	// Synchronize linked booking status to completed
	if session.BookingID != "" {
		database.DB.Model(&models.Booking{}).Where("id = ?", session.BookingID).Update("status", "completed")
	}

	// Award energy credits and update sustainability score
	if energySourceID != "" && kwh > 0 {
		if err := EarnCreditsAndUpdateSustainability(database.DB, session.UserID, creditsEarned, kwh, energySourceID); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update credits: " + err.Error()})
			return
		}
	}

	// Reload updated session (no preloads) to return a slim detail response
	if err := database.DB.First(&session, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, ToSessionDetailResponse(&session))
}

// StartSession godoc
// @Summary Start a session
// @Description Start a session by setting status to "active" and updating start_time. Use /sessions/{id}/stop for lifecycle completion.
// @Tags sessions
// @Produce json
// @Param id path string true "Session ID"
// @Success 200 {object} handlers.SessionDetailResponse
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /sessions/{id}/start [patch]
func StartSessionByID(c *gin.Context) {
	id := c.Param("id")

	var session models.Session
	if err := database.DB.First(&session, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	if session.Status == "active" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Session is already active"})
		return
	}

	if session.Status == "completed" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Session is already completed"})
		return
	}

	updates := map[string]interface{}{
		"status":     "active",
		"start_time": time.Now(),
	}

	if err := database.DB.Model(&session).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Synchronize booking status if linked
	if session.BookingID != "" {
		database.DB.Model(&models.Booking{}).Where("id = ?", session.BookingID).Update("status", "active")
	}

	// Reload updated session row and return a slim detail response.
	if err := database.DB.First(&session, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, ToSessionDetailResponse(&session))
}
