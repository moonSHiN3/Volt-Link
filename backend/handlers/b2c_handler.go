package handlers

import (
	"math"
	"net/http"
	"sort"
	"strconv"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

// --- Response Types ---

type B2CProfileResponse struct {
	User                models.User                 `json:"user"`
	Vehicles            []models.Vehicle            `json:"vehicles"`
	FamilyMembers       []models.FamilyMember       `json:"family_members"`
	CreditAccount       *models.EnergyCreditAccount `json:"credit_account"`
	SustainabilityScore *models.SustainabilityScore `json:"sustainability_score"`
}

// GetB2CProfile godoc
// @Summary Get B2C user profile
// @Description Get full B2C customer profile including vehicles, family, credits summary, and sustainability score
// @Tags users
// @Accept json
// @Produce json
// @Param id path int true "User ID"
// @Success 200 {object} B2CProfileResponse
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /users/{id}/profile [get]
func GetB2CProfile(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
		return
	}

	var user models.User
	if err := database.DB.First(&user, id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	var vehicles []models.Vehicle
	database.DB.Where("driver_id = ?", id).Find(&vehicles)

	var familyMembers []models.FamilyMember
	database.DB.Where("user_id = ?", id).Find(&familyMembers)

	var creditAccount models.EnergyCreditAccount
	var creditPtr *models.EnergyCreditAccount
	if err := database.DB.Preload("Transactions").Where("user_id = ?", id).First(&creditAccount).Error; err == nil {
		creditPtr = &creditAccount
	}

	var sustainability models.SustainabilityScore
	var sustainPtr *models.SustainabilityScore
	if err := database.DB.Where("user_id = ?", id).First(&sustainability).Error; err == nil {
		sustainPtr = &sustainability
	}

	c.JSON(http.StatusOK, B2CProfileResponse{
		User:                user,
		Vehicles:            vehicles,
		FamilyMembers:       familyMembers,
		CreditAccount:       creditPtr,
		SustainabilityScore: sustainPtr,
	})
}

// GetFamilyMembers godoc
// @Summary List family members
// @Description Get all family members for a user
// @Tags users
// @Accept json
// @Produce json
// @Param id path int true "User ID"
// @Success 200 {array} models.FamilyMember
// @Failure 400 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /users/{id}/family [get]
func GetFamilyMembers(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
		return
	}

	var members []models.FamilyMember
	if err := database.DB.Where("user_id = ?", id).Find(&members).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, members)
}

// AddFamilyMember godoc
// @Summary Add a family member
// @Description Add a new family member to a user account
// @Tags users
// @Accept json
// @Produce json
// @Param id path int true "User ID"
// @Param member body models.FamilyMember true "Family member object"
// @Success 201 {object} models.FamilyMember
// @Failure 400 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /users/{id}/family [post]
func AddFamilyMember(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
		return
	}

	var member models.FamilyMember
	if err := c.ShouldBindJSON(&member); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	member.ID = 0
	member.UserID = id
	if err := database.DB.Create(&member).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, member)
}

// DeleteFamilyMember godoc
// @Summary Remove a family member
// @Description Remove a family member from a user account
// @Tags users
// @Accept json
// @Produce json
// @Param id path int true "User ID"
// @Param fid path int true "Family Member ID"
// @Success 200 {object} map[string]string
// @Failure 400 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /users/{id}/family/{fid} [delete]
func DeleteFamilyMember(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
		return
	}

	fid, err := strconv.ParseInt(c.Param("fid"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid family member ID"})
		return
	}

	if err := database.DB.Where("id = ? AND user_id = ?", fid, id).Delete(&models.FamilyMember{}).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Family member removed"})
}

// GetSustainabilityScore godoc
// @Summary Get sustainability score
// @Description Get the sustainability score and carbon ranking for a user
// @Tags users
// @Accept json
// @Produce json
// @Param id path int true "User ID"
// @Success 200 {object} models.SustainabilityScore
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /users/{id}/sustainability [get]
func GetSustainabilityScore(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
		return
	}

	var score models.SustainabilityScore
	if err := database.DB.Preload("User").Where("user_id = ?", id).First(&score).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Sustainability score not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, score)
}

// GetAllUserSessions godoc
// @Summary Get all user charging sessions
// @Description Get all charging sessions for a user with optional status filtering. Returns a slim session payload (charging stats and status only).
// @Tags users, sessions
// @Accept json
// @Produce json
// @Param id path int true "User ID"
// @Param status query string false "Filter by status (e.g., active, completed)"
// @Success 200 {array} handlers.SessionDetailResponse
// @Failure 400 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /users/{id}/sessions [get]
func GetAllUserSessions(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
		return
	}

	var sessions []models.Session
	query := database.DB.Model(&models.Session{}).Where("user_id = ?", id)

	if status := c.Query("status"); status != "" {
		query = query.Where("status = ?", status)
	}

	if err := query.Order("start_time DESC").Find(&sessions).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	out := make([]SessionDetailResponse, 0, len(sessions))
	for i := range sessions {
		out = append(out, ToSessionDetailResponse(&sessions[i]))
	}

	c.JSON(http.StatusOK, out)
}

// --- Live Rates ---

type LiveRateResponse struct {
	StationID         int64   `json:"station_id"`
	StationName       string  `json:"station_name"`
	OperatorID        string  `json:"operator_id"`
	Latitude          float64 `json:"latitude"`
	Longitude         float64 `json:"longitude"`
	DistanceKm        float64 `json:"distance_km"`
	PricePerKwh       float64 `json:"price_per_kwh"`
	AvailableChargers int     `json:"available_chargers"`
	TotalChargers     int     `json:"total_chargers"`
	GridWindow        string  `json:"grid_window"`
	EnergySource      string  `json:"energy_source"`
	AvgRating         float64 `json:"avg_rating"`
	RatingCount       int     `json:"rating_count"`
}

// GetLiveRates godoc
// @Summary Get live charging rates
// @Description Get live charging rates sorted by distance from the given location
// @Tags b2c
// @Accept json
// @Produce json
// @Param lat query number true "Latitude"
// @Param lng query number true "Longitude"
// @Param radius query number false "Search radius in km (default 50)"
// @Success 200 {array} LiveRateResponse
// @Failure 400 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /b2c/live-rates [get]
func GetLiveRates(c *gin.Context) {
	latStr := c.Query("lat")
	lngStr := c.Query("lng")
	if latStr == "" || lngStr == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "lat and lng query parameters are required"})
		return
	}

	lat, err := strconv.ParseFloat(latStr, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid latitude"})
		return
	}
	lng, err := strconv.ParseFloat(lngStr, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid longitude"})
		return
	}

	radiusKm := 50.0
	if r := c.Query("radius"); r != "" {
		if parsed, err := strconv.ParseFloat(r, 64); err == nil {
			radiusKm = parsed
		}
	}

	var locations []models.CPOLocation
	if err := database.DB.Preload("EVSEs.Connectors.Tariff").Preload("EVSEs.EnergySource").Preload("CPOTariffs.EnergySource").Find(&locations).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	var rates []LiveRateResponse
	for _, loc := range locations {
		dist := haversine(lat, lng, loc.Latitude, loc.Longitude)
		if dist > radiusKm {
			continue
		}

		totalConnectors := 0
		availableConnectors := 0
		for _, evse := range loc.EVSEs {
			for _, conn := range evse.Connectors {
				totalConnectors++
				if conn.Status == "available" {
					availableConnectors++
				}
			}
		}

		var pricePerKwh float64
		gridWindow := "off-peak"
		energySource := ""
		if len(loc.CPOTariffs) > 0 {
			pricePerKwh = loc.CPOTariffs[0].BasePricePerKwh
			if pricePerKwh > 10 {
				gridWindow = "peak"
			}
			if loc.CPOTariffs[0].EnergySource != nil {
				energySource = loc.CPOTariffs[0].EnergySource.Name
			}
		}

		// Get average rating
		var avgRating float64
		var ratingCount int64
		database.DB.Model(&models.StationRating{}).Where("station_id = ?", loc.ID).Count(&ratingCount)
		if ratingCount > 0 {
			database.DB.Model(&models.StationRating{}).Where("station_id = ?", loc.ID).Select("COALESCE(AVG(rating), 0)").Scan(&avgRating)
		}

		rates = append(rates, LiveRateResponse{
			StationID:         loc.ID,
			StationName:       loc.Name,
			OperatorID:        loc.OperatorID,
			Latitude:          loc.Latitude,
			Longitude:         loc.Longitude,
			DistanceKm:        math.Round(dist*100) / 100,
			PricePerKwh:       pricePerKwh,
			AvailableChargers: availableConnectors,
			TotalChargers:     totalConnectors,
			GridWindow:        gridWindow,
			EnergySource:      energySource,
			AvgRating:         math.Round(avgRating*10) / 10,
			RatingCount:       int(ratingCount),
		})
	}

	sort.Slice(rates, func(i, j int) bool {
		return rates[i].DistanceKm < rates[j].DistanceKm
	})

	c.JSON(http.StatusOK, rates)
}

// GetStationRates godoc
// @Summary Get live rate detail for a station
// @Description Get detailed live rate information for a specific charging station
// @Tags charging-stations
// @Accept json
// @Produce json
// @Param id path int true "Station ID"
// @Success 200 {object} LiveRateResponse
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /charging-stations/{id}/rates [get]
func GetStationRates(c *gin.Context) {
	stationID, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid station ID"})
		return
	}

	var loc models.CPOLocation
	if err := database.DB.Preload("EVSEs.Connectors").Preload("CPOTariffs.EnergySource").First(&loc, stationID).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Station not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	totalConnectors := 0
	availableConnectors := 0
	for _, evse := range loc.EVSEs {
		for _, conn := range evse.Connectors {
			totalConnectors++
			if conn.Status == "available" {
				availableConnectors++
			}
		}
	}

	var pricePerKwh float64
	gridWindow := "off-peak"
	energySource := ""
	if len(loc.CPOTariffs) > 0 {
		pricePerKwh = loc.CPOTariffs[0].BasePricePerKwh
		if pricePerKwh > 10 {
			gridWindow = "peak"
		}
		if loc.CPOTariffs[0].EnergySource != nil {
			energySource = loc.CPOTariffs[0].EnergySource.Name
		}
	}

	var avgRating float64
	var ratingCount int64
	database.DB.Model(&models.StationRating{}).Where("station_id = ?", loc.ID).Count(&ratingCount)
	if ratingCount > 0 {
		database.DB.Model(&models.StationRating{}).Where("station_id = ?", loc.ID).Select("COALESCE(AVG(rating), 0)").Scan(&avgRating)
	}

	c.JSON(http.StatusOK, LiveRateResponse{
		StationID:         loc.ID,
		StationName:       loc.Name,
		OperatorID:        loc.OperatorID,
		Latitude:          loc.Latitude,
		Longitude:         loc.Longitude,
		PricePerKwh:       pricePerKwh,
		AvailableChargers: availableConnectors,
		TotalChargers:     totalConnectors,
		GridWindow:        gridWindow,
		EnergySource:      energySource,
		AvgRating:         math.Round(avgRating*10) / 10,
		RatingCount:       int(ratingCount),
	})
}

// Haversine formula to compute distance between two lat/lng points in km
func haversine(lat1, lng1, lat2, lng2 float64) float64 {
	const R = 6371.0
	dLat := (lat2 - lat1) * math.Pi / 180
	dLng := (lng2 - lng1) * math.Pi / 180
	a := math.Sin(dLat/2)*math.Sin(dLat/2) +
		math.Cos(lat1*math.Pi/180)*math.Cos(lat2*math.Pi/180)*
			math.Sin(dLng/2)*math.Sin(dLng/2)
	cc := 2 * math.Atan2(math.Sqrt(a), math.Sqrt(1-a))
	return R * cc
}
