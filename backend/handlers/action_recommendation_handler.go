package handlers

import (
	"encoding/json"
	"net/http"

	"github.com/gin-gonic/gin"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

// GetFleetActionRecommendations godoc
// @Summary List fleet action recommendations
// @Description Get a list of actionable insights/recommendations for a fleet
// @Tags fleet
// @Accept json
// @Produce json
// @Param id path string true "Fleet ID"
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Param status query string false "Filter by status"
// @Success 200 {object} PaginatedResponse
// @Failure 500 {object} map[string]string
// @Router /fleets/{id}/action-recommendations [get]
func GetFleetActionRecommendations(c *gin.Context) {
	fleetID := c.Param("id")

	var recommendations []models.ActionRecommendation
	query := database.DB.Model(&models.ActionRecommendation{}).Where("fleet_id = ?", fleetID)

	if status := c.Query("status"); status != "" {
		query = query.Where("status = ?", status)
	}

	query = query.Order("created_at DESC")

	resp, err := Paginate(query, ParsePagination(c), &recommendations)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// For convenience in the frontend, parse context_data to an object if possible
	type ActionRecommendationResponse struct {
		models.ActionRecommendation
		ContextDataObj interface{}              `json:"context_data_obj,omitempty"`
		Actions        []map[string]interface{} `json:"actions,omitempty"`
	}

	var results []ActionRecommendationResponse
	for _, r := range recommendations {
		var ctx interface{}
		if r.ContextData != "" {
			json.Unmarshal([]byte(r.ContextData), &ctx)
		}

		// Simple logic to add actions based on priority/type to match frontend mock
		var actions []map[string]interface{}
		switch r.Type {
		case "critical-battery":
			actions = append(actions, map[string]interface{}{"type": "route-to-station", "label": "Route to Station", "iconName": "navigation"})
		case "service-overdue":
			actions = append(actions, map[string]interface{}{"type": "schedule-service", "label": "Schedule Now", "iconName": "calendar"})
		case "charging-complete":
			actions = append(actions, map[string]interface{}{"type": "assign-route", "label": "Assign Route", "iconName": "truck"})
		case "unassigned-vehicles":
			actions = append(actions, map[string]interface{}{"type": "auto-assign-drivers", "label": "Auto-Assign Drivers", "iconName": nil})
		case "declined-recommendations":
			actions = append(actions, map[string]interface{}{"type": "review-declines", "label": "Review Reasons", "iconName": nil})
		case "peak-charging-soon":
			actions = append(actions, map[string]interface{}{"type": "prepare-fleet", "label": "Prepare Fleet", "iconName": nil})
		case "service-approaching":
			actions = append(actions, map[string]interface{}{"type": "plan-schedule", "label": "Plan Maintenance", "iconName": nil})
		case "daily-report":
			actions = append(actions, map[string]interface{}{"type": "view-report", "label": "View Report", "iconName": nil})
		}

		results = append(results, ActionRecommendationResponse{
			ActionRecommendation: r,
			ContextDataObj:       ctx,
			Actions:              actions,
		})
	}

	// Replace data items with our augmented structs
	resp.Data = results
	c.JSON(http.StatusOK, resp)
}

// CreateFleetActionRecommendation godoc
// @Summary Create an action recommendation
// @Description Creates a new actionable recommendation for a fleet
// @Tags fleet
// @Accept json
// @Produce json
// @Param id path string true "Fleet ID"
// @Param recommendation body models.ActionRecommendation true "Recommendation details"
// @Success 201 {object} models.ActionRecommendation
// @Failure 400 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /fleets/{id}/action-recommendations [post]
func CreateFleetActionRecommendation(c *gin.Context) {
	fleetID := c.Param("id")

	var recommendation models.ActionRecommendation
	if err := c.ShouldBindJSON(&recommendation); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	recommendation.FleetID = fleetID

	if err := database.DB.Create(&recommendation).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, recommendation)
}
