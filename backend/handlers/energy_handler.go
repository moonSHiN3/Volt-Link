package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

func GetEnergySources(c *gin.Context) {
	var sources []models.EnergySource
	query := database.DB

	if active := c.Query("active"); active == "true" {
		query = query.Where("is_active = ?", true)
	}

	if err := query.Find(&sources).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, sources)
}

func GetEnergySource(c *gin.Context) {
	id := c.Param("id")

	var source models.EnergySource
	if err := database.DB.First(&source, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Energy source not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, source)
}

func CreateEnergySource(c *gin.Context) {
	var source models.EnergySource
	if err := c.ShouldBindJSON(&source); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := database.DB.Create(&source).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, source)
}

func GetEnergyCreditAccounts(c *gin.Context) {
	var accounts []models.EnergyCreditAccount
	if err := database.DB.Preload("User").Find(&accounts).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, accounts)
}

func GetEnergyCreditAccount(c *gin.Context) {
	id := c.Param("id")

	var account models.EnergyCreditAccount
	if err := database.DB.Preload("User").Preload("Transactions").First(&account, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Energy credit account not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, account)
}

func GetCPOConsumption(c *gin.Context) {
	var consumption []models.CPOConsumption
	query := database.DB

	if locationId := c.Query("location_id"); locationId != "" {
		query = query.Where("cpo_location_id = ?", locationId)
	}

	if err := query.Order("date DESC").Find(&consumption).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, consumption)
}
