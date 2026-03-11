package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

// GetEnergySources godoc
// @Summary Get all Energy Sources
// @Description Retrieve a list of all energy sources
// @Tags discom
// @Accept json
// @Produce json
// @Param active query boolean false "Filter by active status"
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} PaginatedResponse
// @Failure 500 {object} map[string]interface{}
// @Router /energy-sources [get]
func GetEnergySources(c *gin.Context) {
	var sources []models.EnergySource
	query := database.DB.Model(&models.EnergySource{})

	if active := c.Query("active"); active == "true" {
		query = query.Where("is_active = ?", true)
	}

	resp, err := Paginate(query, ParsePagination(c), &sources)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, resp)
}
