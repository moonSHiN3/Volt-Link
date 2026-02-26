package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

// GetSessions godoc
// @Summary Get all Sessions
// @Description Retrieve a list of all charging sessions
// @Tags sessions
// @Accept json
// @Produce json
// @Param status query string false "Filter by Status"
// @Param fleet_id query string false "Filter by Fleet ID"
// @Success 200 {array} models.Session
// @Failure 500 {object} map[string]interface{}
// @Router /sessions [get]
func GetSessions(c *gin.Context) {
	var sessions []models.Session
	query := database.DB

	if status := c.Query("status"); status != "" {
		query = query.Where("status = ?", status)
	}
	if fleetId := c.Query("fleet_id"); fleetId != "" {
		query = query.Where("fleet_id = ?", fleetId)
	}

	if err := query.Preload("Vehicle").Order("start_time DESC").Find(&sessions).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, sessions)
}

// GetSession godoc
// @Summary Get Session by ID
// @Description Retrieve a specific charging session by its ID
// @Tags sessions
// @Accept json
// @Produce json
// @Param id path string true "Session ID"
// @Success 200 {object} models.Session
// @Failure 404 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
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
	c.JSON(http.StatusOK, session)
}

// CreateSession godoc
// @Summary Create a Session
// @Description Create a new charging session
// @Tags sessions
// @Accept json
// @Produce json
// @Param session body models.Session true "Session object"
// @Success 201 {object} models.Session
// @Failure 400 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /sessions [post]
func CreateSession(c *gin.Context) {
	var session models.Session
	if err := c.ShouldBindJSON(&session); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := database.DB.Create(&session).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, session)
}

// UpdateSession godoc
// @Summary Update a Session
// @Description Update an existing charging session by ID
// @Tags sessions
// @Accept json
// @Produce json
// @Param id path string true "Session ID"
// @Param session body models.Session true "Updated Session object"
// @Success 200 {object} models.Session
// @Failure 400 {object} map[string]interface{}
// @Failure 404 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /sessions/{id} [put]
func UpdateSession(c *gin.Context) {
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

	var input models.Session
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	database.DB.Model(&session).Updates(input)
	c.JSON(http.StatusOK, session)
}

// DeleteSession godoc
// @Summary Delete a Session
// @Description Delete a specific charging session by ID
// @Tags sessions
// @Accept json
// @Produce json
// @Param id path string true "Session ID"
// @Success 200 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /sessions/{id} [delete]
func DeleteSession(c *gin.Context) {
	id := c.Param("id")
	if err := database.DB.Delete(&models.Session{}, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Session deleted"})
}
