package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

// GetGridLocations godoc
// @Summary Get all Grid Locations
// @Description Retrieve a list of all grid locations
// @Tags discom
// @Accept json
// @Produce json
// @Param discom_id path string true "DISCOM ID"
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} PaginatedResponse
// @Failure 500 {object} map[string]interface{}
// @Router /discoms/{discom_id}/grid-locations [get]
func GetGridLocations(c *gin.Context) {
	var locations []models.GridLocation
	query := database.DB.Model(&models.GridLocation{}).Preload("Manager")
	resp, err := Paginate(query, ParsePagination(c), &locations)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, resp)
}

// GetGridLocation godoc
// @Summary Get Grid Location by ID
// @Description Retrieve a specific grid location by its ID
// @Tags discom
// @Accept json
// @Produce json
// @Param discom_id path string true "DISCOM ID"
// @Param id path string true "Grid Location ID"
// @Success 200 {object} models.GridLocation
// @Failure 404 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /discoms/{discom_id}/grid-locations/{id} [get]
func GetGridLocation(c *gin.Context) {
	id := c.Param("id")

	var location models.GridLocation
	if err := database.DB.Preload("Manager").Preload("GridTariffs").Preload("CPOLocations").First(&location, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Grid location not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, location)
}

// CreateGridLocation godoc
// @Summary Create a Grid Location
// @Description Create a new grid location
// @Tags discom
// @Accept json
// @Produce json
// @Param discom_id path string true "DISCOM ID"
// @Param location body models.GridLocation true "Grid Location object"
// @Success 201 {object} models.GridLocation
// @Failure 400 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /discoms/{discom_id}/grid-locations [post]
func CreateGridLocation(c *gin.Context) {
	var location models.GridLocation
	if err := c.ShouldBindJSON(&location); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := database.DB.Create(&location).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, location)
}

// UpdateGridLocation godoc
// @Summary Update a Grid Location
// @Description Update an existing grid location by ID
// @Tags discom
// @Accept json
// @Produce json
// @Param discom_id path string true "DISCOM ID"
// @Param id path string true "Grid Location ID"
// @Param location body models.GridLocation true "Updated Grid Location object"
// @Success 200 {object} models.GridLocation
// @Failure 400 {object} map[string]interface{}
// @Failure 404 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /discoms/{discom_id}/grid-locations/{id} [put]
func UpdateGridLocation(c *gin.Context) {
	id := c.Param("id")

	var location models.GridLocation
	if err := database.DB.First(&location, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Grid location not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	var input models.GridLocation
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	database.DB.Model(&location).Updates(input)
	c.JSON(http.StatusOK, location)
}

// DeleteGridLocation godoc
// @Summary Delete a Grid Location
// @Description Delete a specific grid location by ID
// @Tags discom
// @Accept json
// @Produce json
// @Param discom_id path string true "DISCOM ID"
// @Param id path string true "Grid Location ID"
// @Success 200 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /discoms/{discom_id}/grid-locations/{id} [delete]
func DeleteGridLocation(c *gin.Context) {
	id := c.Param("id")
	if err := database.DB.Delete(&models.GridLocation{}, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Grid location deleted"})
}

// GetGridTariffs godoc
// @Summary Get all Grid Tariffs
// @Description Retrieve a list of all grid tariffs
// @Tags discom
// @Accept json
// @Produce json
// @Param discom_id path string true "DISCOM ID"
// @Param location_id query string false "Filter by Location ID"
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} PaginatedResponse
// @Failure 500 {object} map[string]interface{}
// @Router /discoms/{discom_id}/grid-tariffs [get]
func GetGridTariffs(c *gin.Context) {
	var tariffs []models.GridTariff
	query := database.DB.Model(&models.GridTariff{}).Preload("EnergySource")

	if locationId := c.Query("location_id"); locationId != "" {
		query = query.Where("location_id = ?", locationId)
	}

	resp, err := Paginate(query, ParsePagination(c), &tariffs)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, resp)
}

// GetGridTariff godoc
// @Summary Get Grid Tariff by ID
// @Description Retrieve a specific grid tariff by its ID
// @Tags discom
// @Accept json
// @Produce json
// @Param discom_id path string true "DISCOM ID"
// @Param id path string true "Grid Tariff ID"
// @Success 200 {object} models.GridTariff
// @Failure 404 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /discoms/{discom_id}/grid-tariffs/{id} [get]
func GetGridTariff(c *gin.Context) {
	id := c.Param("id")

	var tariff models.GridTariff
	if err := database.DB.Preload("EnergySource").Preload("Location").First(&tariff, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Grid tariff not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, tariff)
}

// CreateGridTariff godoc
// @Summary Create a Grid Tariff
// @Description Create a new grid tariff
// @Tags discom
// @Accept json
// @Produce json
// @Param discom_id path string true "DISCOM ID"
// @Param tariff body models.GridTariff true "Grid Tariff object"
// @Success 201 {object} models.GridTariff
// @Failure 400 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /discoms/{discom_id}/grid-tariffs [post]
func CreateGridTariff(c *gin.Context) {
	var tariff models.GridTariff
	if err := c.ShouldBindJSON(&tariff); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := database.DB.Create(&tariff).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, tariff)
}

// UpdateGridTariff godoc
// @Summary Update a Grid Tariff
// @Description Update an existing grid tariff by ID
// @Tags discom
// @Accept json
// @Produce json
// @Param discom_id path string true "DISCOM ID"
// @Param id path string true "Grid Tariff ID"
// @Param tariff body models.GridTariff true "Updated Grid Tariff object"
// @Success 200 {object} models.GridTariff
// @Failure 400 {object} map[string]interface{}
// @Failure 404 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /discoms/{discom_id}/grid-tariffs/{id} [put]
func UpdateGridTariff(c *gin.Context) {
	id := c.Param("id")

	var tariff models.GridTariff
	if err := database.DB.First(&tariff, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Grid tariff not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	var input models.GridTariff
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	database.DB.Model(&tariff).Updates(input)
	c.JSON(http.StatusOK, tariff)
}

// DeleteGridTariff godoc
// @Summary Delete a Grid Tariff
// @Description Delete a specific grid tariff by ID
// @Tags discom
// @Accept json
// @Produce json
// @Param discom_id path string true "DISCOM ID"
// @Param id path string true "Grid Tariff ID"
// @Success 200 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /discoms/{discom_id}/grid-tariffs/{id} [delete]
func DeleteGridTariff(c *gin.Context) {
	id := c.Param("id")
	if err := database.DB.Delete(&models.GridTariff{}, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Grid tariff deleted"})
}

// GetGridPricingChangeLogs godoc
// @Summary Get Grid Pricing Change Logs
// @Description Retrieve a list of grid pricing change logs
// @Tags discom
// @Accept json
// @Produce json
// @Param discom_id path string true "DISCOM ID"
// @Param tariff_id query string false "Filter by Tariff ID"
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} PaginatedResponse
// @Failure 500 {object} map[string]interface{}
// @Router /discoms/{discom_id}/grid-pricing-change-logs [get]
func GetGridPricingChangeLogs(c *gin.Context) {
	var logs []models.GridPricingChangeLog
	query := database.DB.Model(&models.GridPricingChangeLog{}).Preload("ChangedBy")

	if tariffId := c.Query("tariff_id"); tariffId != "" {
		query = query.Where("tariff_id = ?", tariffId)
	}

	query = query.Order("changed_at DESC")
	resp, err := Paginate(query, ParsePagination(c), &logs)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, resp)
}
