package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

// GetEnergySources godoc
// @Summary Get all Energy Sources
// @Description Retrieve a list of all energy sources
// @Tags energy
// @Accept json
// @Produce json
// @Param active query boolean false "Filter by active status"
// @Success 200 {array} models.EnergySource
// @Failure 500 {object} map[string]interface{}
// @Router /energy-sources [get]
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

// GetEnergySource godoc
// @Summary Get Energy Source by ID
// @Description Retrieve a specific energy source by its ID
// @Tags energy
// @Accept json
// @Produce json
// @Param id path string true "Energy Source ID"
// @Success 200 {object} models.EnergySource
// @Failure 404 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /energy-sources/{id} [get]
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

// CreateEnergySource godoc
// @Summary Create an Energy Source
// @Description Create a new energy source
// @Tags energy
// @Accept json
// @Produce json
// @Param source body models.EnergySource true "Energy Source object"
// @Success 201 {object} models.EnergySource
// @Failure 400 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /energy-sources [post]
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

// GetEnergyCreditAccounts godoc
// @Summary Get Energy Credit Accounts
// @Description Retrieve a list of energy credit accounts
// @Tags energy-credits
// @Accept json
// @Produce json
// @Success 200 {array} models.EnergyCreditAccount
// @Failure 500 {object} map[string]interface{}
// @Router /energy-credit-accounts [get]
func GetEnergyCreditAccounts(c *gin.Context) {
	var accounts []models.EnergyCreditAccount
	if err := database.DB.Preload("User").Find(&accounts).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, accounts)
}

// GetEnergyCreditAccount godoc
// @Summary Get Energy Credit Account by ID
// @Description Retrieve a specific energy credit account by its ID
// @Tags energy-credits
// @Accept json
// @Produce json
// @Param id path string true "Energy Credit Account ID"
// @Success 200 {object} models.EnergyCreditAccount
// @Failure 404 {object} map[string]interface{}
// @Failure 500 {object} map[string]interface{}
// @Router /energy-credit-accounts/{id} [get]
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

// GetCPOConsumption godoc
// @Summary Get CPO Consumption
// @Description Retrieve CPO consumption records
// @Tags consumption
// @Accept json
// @Produce json
// @Param location_id query string false "Filter by Location ID"
// @Success 200 {array} models.CPOConsumption
// @Failure 500 {object} map[string]interface{}
// @Router /cpo-consumption [get]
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
