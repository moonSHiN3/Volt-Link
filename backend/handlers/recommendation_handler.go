package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

// GetRecommendations godoc
// @Summary Get all Recommendations
// @Description Retrieve a list of all AI recommendations
// @Tags vehicle
// @Accept json
// @Produce json
// @Param status query string false "Filter by Status"
// @Success 200 {array} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /recommendations [get]
func GetRecommendations(c *gin.Context) {
	var recs []models.AIRecommendation
	query := database.DB.Preload("EVSE")

	if status := c.Query("status"); status != "" {
		query = query.Where("status = ?", status)
	}

	if err := query.Find(&recs).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	type RecResponse struct {
		models.AIRecommendation
		StationName string `json:"station_name"`
		StationID   string `json:"station_id"`
	}

	var response []RecResponse
	for _, rec := range recs {
		r := RecResponse{AIRecommendation: rec}
		if rec.EVSE != nil {
			var cpoLoc models.CPOLocation
			if err := database.DB.First(&cpoLoc, "id = ?", rec.EVSE.LocationID).Error; err == nil {
				r.StationName = cpoLoc.Name
				r.StationID = "STN" + rec.EVSE.LocationID
			}
		}
		response = append(response, r)
	}

	c.JSON(http.StatusOK, response)
}

// GetRecommendation godoc
// @Summary Get Recommendation by ID
// @Description Retrieve a specific AI recommendation by its ID
// @Tags vehicle
// @Accept json
// @Produce json
// @Param id path string true "Recommendation ID"
// @Success 200 {object} models.AIRecommendation
// @Failure 404 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /recommendations/{id} [get]
func GetRecommendation(c *gin.Context) {
	id := c.Param("id")

	var rec models.AIRecommendation
	if err := database.DB.First(&rec, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Recommendation not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, rec)
}

// CreateRecommendation godoc
// @Summary Create a Recommendation
// @Description Create a new AI recommendation
// @Tags vehicle
// @Accept json
// @Produce json
// @Param recommendation body models.AIRecommendation true "AI Recommendation object"
// @Success 201 {object} models.AIRecommendation
// @Failure 400 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /recommendations [post]
func CreateRecommendation(c *gin.Context) {
	var rec models.AIRecommendation
	if err := c.ShouldBindJSON(&rec); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := database.DB.Create(&rec).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, rec)
}

// UpdateRecommendation godoc
// @Summary Update a Recommendation
// @Description Update an existing AI recommendation by ID
// @Tags vehicle
// @Accept json
// @Produce json
// @Param id path string true "Recommendation ID"
// @Param recommendation body models.AIRecommendation true "Updated AI Recommendation object"
// @Success 200 {object} models.AIRecommendation
// @Failure 400 {object} map[string]interface{}
// @Failure 404 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /recommendations/{id} [put]
func UpdateRecommendation(c *gin.Context) {
	id := c.Param("id")

	var rec models.AIRecommendation
	if err := database.DB.First(&rec, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Recommendation not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	var input models.AIRecommendation
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	database.DB.Model(&rec).Updates(input)
	c.JSON(http.StatusOK, rec)
}

// DeleteRecommendation godoc
// @Summary Delete a Recommendation
// @Description Delete a specific AI recommendation by ID
// @Tags vehicle
// @Accept json
// @Produce json
// @Param id path string true "Recommendation ID"
// @Success 200 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /recommendations/{id} [delete]
func DeleteRecommendation(c *gin.Context) {
	id := c.Param("id")
	if err := database.DB.Delete(&models.AIRecommendation{}, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Recommendation deleted"})
}

// GetVehicleRecommendations godoc
// @Summary Get recommendations for a vehicle
// @Description Retrieve AI recommendations for a specific vehicle by its ID
// @Tags vehicle
// @Accept json
// @Produce json
// @Param id path string true "Vehicle ID"
// @Param status query string false "Filter by Status"
// @Success 200 {array} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /vehicles/{id}/recommendations [get]
func GetVehicleRecommendations(c *gin.Context) {
	vehicleID := c.Param("id")

	var recs []models.AIRecommendation
	query := database.DB.Preload("EVSE").Where("vehicle_id = ?", vehicleID)

	if status := c.Query("status"); status != "" {
		query = query.Where("status = ?", status)
	}

	if err := query.Find(&recs).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	type RecResponse struct {
		models.AIRecommendation
		StationName string `json:"station_name"`
		StationID   string `json:"station_id"`
	}

	var response []RecResponse
	for _, rec := range recs {
		r := RecResponse{AIRecommendation: rec}
		if rec.EVSE != nil {
			var cpoLoc models.CPOLocation
			if err := database.DB.First(&cpoLoc, "id = ?", rec.EVSE.LocationID).Error; err == nil {
				r.StationName = cpoLoc.Name
				r.StationID = "STN" + rec.EVSE.LocationID
			}
		}
		response = append(response, r)
	}

	c.JSON(http.StatusOK, response)
}
