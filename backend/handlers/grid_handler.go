package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

func GetGridLocations(c *gin.Context) {
	var locations []models.GridLocation
	if err := database.DB.Preload("Manager").Find(&locations).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, locations)
}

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

func DeleteGridLocation(c *gin.Context) {
	id := c.Param("id")
	if err := database.DB.Delete(&models.GridLocation{}, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Grid location deleted"})
}

func GetGridTariffs(c *gin.Context) {
	var tariffs []models.GridTariff
	query := database.DB.Preload("EnergySource")

	if locationId := c.Query("location_id"); locationId != "" {
		query = query.Where("location_id = ?", locationId)
	}

	if err := query.Find(&tariffs).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, tariffs)
}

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

func DeleteGridTariff(c *gin.Context) {
	id := c.Param("id")
	if err := database.DB.Delete(&models.GridTariff{}, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Grid tariff deleted"})
}

func GetGridPricingChangeLogs(c *gin.Context) {
	var logs []models.GridPricingChangeLog
	query := database.DB.Preload("ChangedBy")

	if tariffId := c.Query("tariff_id"); tariffId != "" {
		query = query.Where("tariff_id = ?", tariffId)
	}

	if err := query.Order("changed_at DESC").Find(&logs).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, logs)
}
