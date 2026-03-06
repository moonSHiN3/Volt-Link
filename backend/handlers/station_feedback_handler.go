package handlers

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

// --- Request Types ---

type CreateRatingRequest struct {
	UserID    int64  `json:"user_id" binding:"required"`
	SessionID string `json:"session_id"`
	Rating    int    `json:"rating" binding:"required,min=1,max=5"`
	Comment   string `json:"comment"`
}

type CreateIssueReportRequest struct {
	UserID      int64  `json:"user_id" binding:"required"`
	IssueType   string `json:"issue_type" binding:"required"` // not_working, safety_hazard, billing_issue, other
	Description string `json:"description" binding:"required"`
}

// CreateStationRating godoc
// @Summary Rate a charging station
// @Description Add a rating for a CPO station after a charging session
// @Tags charging-stations
// @Accept json
// @Produce json
// @Param id path int true "Station ID"
// @Param rating body CreateRatingRequest true "Rating details"
// @Success 201 {object} models.StationRating
// @Failure 400 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /charging-stations/{id}/ratings [post]
func CreateStationRating(c *gin.Context) {
	stationID, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid station ID"})
		return
	}

	var req CreateRatingRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	rating := models.StationRating{
		UserID:    req.UserID,
		StationID: stationID,
		SessionID: req.SessionID,
		Rating:    req.Rating,
		Comment:   req.Comment,
	}

	if err := database.DB.Create(&rating).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, rating)
}

// GetAllStationRatings godoc
// @Summary Get all station ratings
// @Description Get a paginated list of ratings and aggregates for a charging station.
// @Tags charging-stations
// @Accept json
// @Produce json
// @Param id path int true "Station ID"
// @Success 200 {object} map[string]interface{}
// @Failure 400 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /charging-stations/{id}/ratings [get]
func GetAllStationRatings(c *gin.Context) {
	stationID, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid station ID"})
		return
	}

	// Fast path for stats:
	var allRatings []models.StationRating
	database.DB.Where("station_id = ?", stationID).Find(&allRatings)
	var avgRating float64
	var totalRatings int = len(allRatings)
	if totalRatings > 0 {
		total := 0
		for _, r := range allRatings {
			total += r.Rating
		}
		avgRating = float64(total) / float64(totalRatings)
	}

	// Apply query for pagination
	var ratings []models.StationRating
	query := database.DB.Model(&models.StationRating{}).Preload("User").Where("station_id = ?", stationID).Order("created_at DESC")
	resp, err := Paginate(query, ParsePagination(c), &ratings)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"station_id":   stationID,
		"avg_rating":   avgRating,
		"rating_count": totalRatings,
		"ratings":      resp,
	})
}

// ReportStationIssue godoc
// @Summary Report station issue
// @Description Mark a station as not working or report another issue
// @Tags charging-stations
// @Accept json
// @Produce json
// @Param id path int true "Station ID"
// @Param issue body CreateIssueReportRequest true "Issue details"
// @Success 201 {object} models.StationIssueReport
// @Failure 400 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /charging-stations/{id}/issues [post]
func ReportStationIssue(c *gin.Context) {
	stationID, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid station ID"})
		return
	}

	var req CreateIssueReportRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	issue := models.StationIssueReport{
		UserID:      req.UserID,
		StationID:   stationID,
		IssueType:   req.IssueType,
		Description: req.Description,
		Status:      "open",
	}

	if err := database.DB.Create(&issue).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, issue)
}

// GetStationIssues godoc
// @Summary Get station issues
// @Description Get open issue reports for a charging station
// @Tags charging-stations
// @Accept json
// @Produce json
// @Param id path int true "Station ID"
// @Param status query string false "Filter by status (open, acknowledged, resolved)"
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} PaginatedResponse
// @Failure 400 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /charging-stations/{id}/issues [get]
func GetStationIssues(c *gin.Context) {
	stationID, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid station ID"})
		return
	}

	query := database.DB.Preload("User").Where("station_id = ?", stationID)

	if status := c.Query("status"); status != "" {
		query = query.Where("status = ?", status)
	} else {
		query = query.Where("status IN ?", []string{"open", "acknowledged"})
	}

	var issues []models.StationIssueReport
	query = query.Model(&models.StationIssueReport{}).Order("created_at DESC")

	resp, err := Paginate(query, ParsePagination(c), &issues)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, resp)
}
