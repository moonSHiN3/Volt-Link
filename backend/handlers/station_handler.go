package handlers

import (
	"fmt"
	"math"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

type StationResponse struct {
	ID                int64    `json:"id"`
	Name              string   `json:"name"`
	OperatorID        string   `json:"operator_id"`
	City              string   `json:"city"`
	Country           string   `json:"country"`
	Latitude          float64  `json:"latitude"`
	Longitude         float64  `json:"longitude"`
	AvailableChargers int      `json:"available_chargers"`
	TotalChargers     int      `json:"total_chargers"`
	PricePerKwh       float64  `json:"price_per_kwh"`
	GridWindow        string   `json:"grid_window"`
	ChargingTypes     []string `json:"charging_types"`
	MaxPowerKw        float64  `json:"max_power_kw"`
	CreatedAt         string   `json:"created_at"`
}

// HaversineKm returns the great-circle distance in km between two lat/lng points.
func HaversineKm(lat1, lon1, lat2, lon2 float64) float64 {
	const R = 6371.0
	dLat := (lat2 - lat1) * math.Pi / 180
	dLon := (lon2 - lon1) * math.Pi / 180
	a := math.Sin(dLat/2)*math.Sin(dLat/2) +
		math.Cos(lat1*math.Pi/180)*math.Cos(lat2*math.Pi/180)*
			math.Sin(dLon/2)*math.Sin(dLon/2)
	return R * 2 * math.Atan2(math.Sqrt(a), math.Sqrt(1-a))
}

// GetChargingStations godoc
// @Summary List charging stations
// @Description Get a list of charging stations with availability info
// @Tags charging-stations
// @Accept json
// @Produce json
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Param lat query number false "Latitude for proximity filter"
// @Param lng query number false "Longitude for proximity filter"
// @Param radius_km query number false "Radius in km for proximity filter (default 10)"
// @Success 200 {object} PaginatedResponse
// @Failure 500 {object} map[string]string
// @Router /charging-stations [get]
func GetChargingStations(c *gin.Context) {
	// Parse optional lat/lng/radius proximity filter
	var filterByLocation bool
	var filterLat, filterLng, radiusKm float64
	if latStr := c.Query("lat"); latStr != "" {
		if lngStr := c.Query("lng"); lngStr != "" {
			parsedLat, errLat := strconv.ParseFloat(latStr, 64)
			parsedLng, errLng := strconv.ParseFloat(lngStr, 64)
			if errLat == nil && errLng == nil {
				filterByLocation = true
				filterLat = parsedLat
				filterLng = parsedLng
				radiusKm = 10.0 // default radius
				if rStr := c.Query("radius_km"); rStr != "" {
					if r, err := strconv.ParseFloat(rStr, 64); err == nil && r > 0 {
						radiusKm = r
					}
				}
			}
		}
	}

	var locations []models.CPOLocation
	query := database.DB.Model(&models.CPOLocation{}).Preload("EVSEs.Connectors").Preload("CPOTariffs")

	// Apply bounding-box pre-filter when lat/lng provided (fast index-friendly)
	if filterByLocation {
		latDelta := radiusKm / 111.0
		lngDelta := radiusKm / (111.0 * math.Cos(filterLat*math.Pi/180))
		query = query.
			Where("latitude BETWEEN ? AND ?", filterLat-latDelta, filterLat+latDelta).
			Where("longitude BETWEEN ? AND ?", filterLng-lngDelta, filterLng+lngDelta)
	}

	resp, err := Paginate(query, ParsePagination(c), &locations)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	var stations []StationResponse
	for _, loc := range locations {
		// Skip stations outside exact radius (Haversine check after bounding-box)
		if filterByLocation {
			if HaversineKm(filterLat, filterLng, loc.Latitude, loc.Longitude) > radiusKm {
				continue
			}
		}

		totalConnectors := 0
		availableConnectors := 0
		typeSet := map[string]struct{}{}
		var maxPowerKw float64
		for _, evse := range loc.EVSEs {
			for _, conn := range evse.Connectors {
				totalConnectors++
				if conn.Status == "available" {
					availableConnectors++
				}
				if conn.ConnectorType != "" {
					typeSet[conn.ConnectorType] = struct{}{}
				}
				if conn.PowerKw > maxPowerKw {
					maxPowerKw = conn.PowerKw
				}
			}
		}

		chargingTypes := make([]string, 0, len(typeSet))
		for ct := range typeSet {
			chargingTypes = append(chargingTypes, ct)
		}

		var pricePerKwh float64
		gridWindow := "off-peak"
		if len(loc.CPOTariffs) > 0 {
			pricePerKwh = loc.CPOTariffs[0].BasePricePerKwh
			if pricePerKwh > 10 {
				gridWindow = "peak"
			}
		}

		stations = append(stations, StationResponse{
			ID:                loc.ID,
			Name:              loc.Name,
			OperatorID:        loc.OperatorID,
			City:              loc.City,
			Country:           loc.Country,
			Latitude:          loc.Latitude,
			Longitude:         loc.Longitude,
			AvailableChargers: availableConnectors,
			TotalChargers:     totalConnectors,
			PricePerKwh:       pricePerKwh,
			GridWindow:        gridWindow,
			ChargingTypes:     chargingTypes,
			MaxPowerKw:        maxPowerKw,
			CreatedAt:         loc.CreatedAt.Format("2006-01-02"),
		})
	}

	if stations == nil {
		stations = []StationResponse{}
	}
	resp.Data = stations
	c.JSON(http.StatusOK, resp)
}

// GetChargingStation godoc
// @Summary Get a charging station
// @Description Get a single charging station by ID
// @Tags charging-stations
// @Accept json
// @Produce json
// @Param id path int true "Station ID"
// @Success 200 {object} models.CPOLocation
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /charging-stations/{id} [get]
func GetChargingStation(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid station ID"})
		return
	}

	var loc models.CPOLocation
	if err := database.DB.Preload("EVSEs.Connectors").Preload("CPOTariffs").Preload("Manager").First(&loc, id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Station not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, loc)
}

// CreateStation godoc
// @Summary Create a charging station
// @Description Create a new charging station
// @Tags charging-stations
// @Accept json
// @Produce json
// @Param station body models.CPOLocation true "Station object"
// @Success 201 {object} models.CPOLocation
// @Failure 400 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /charging-stations [post]
func CreateStation(c *gin.Context) {
	var location models.CPOLocation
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

// UpdateStation godoc
// @Summary Update a charging station
// @Description Update an existing charging station by ID
// @Tags charging-stations
// @Accept json
// @Produce json
// @Param id path int true "Station ID"
// @Param station body models.CPOLocation true "Updated station object"
// @Success 200 {object} models.CPOLocation
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /charging-stations/{id} [put]
func UpdateStation(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid station ID"})
		return
	}

	var location models.CPOLocation
	if err := database.DB.First(&location, id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Station not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	var input models.CPOLocation
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	database.DB.Model(&location).Updates(input)
	c.JSON(http.StatusOK, location)
}

// DeleteStation godoc
// @Summary Delete a charging station
// @Description Delete a charging station by ID
// @Tags charging-stations
// @Accept json
// @Produce json
// @Param id path int true "Station ID"
// @Success 200 {object} map[string]string
// @Failure 400 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /charging-stations/{id} [delete]
func DeleteStation(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid station ID"})
		return
	}

	if err := database.DB.Delete(&models.CPOLocation{}, id).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Station deleted"})
}

// GetAllStationForecastPoints godoc
// @Summary Get all charging station demand forecast points
// @Description Get a list of forecast points for a charging station derived from its historical consumption.
// @Tags charging-stations
// @Accept json
// @Produce json
// @Param id path int true "Station ID"
// @Param horizon_days query int false "Forecast horizon in days (default 90)"
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(100)
// @Success 200 {object} PaginatedResponse
// @Failure 400 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /charging-stations/{id}/forecast-points [get]
func GetAllStationForecastPoints(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid station ID"})
		return
	}

	// Optional horizon override, defaults to 90 days to support 7/30/90 filters on the frontend.
	horizonDays := 90
	if hStr := c.Query("horizon_days"); hStr != "" {
		if parsed, err := strconv.Atoi(hStr); err == nil && parsed > 0 && parsed <= 365 {
			horizonDays = parsed
		}
	}

	points, err := computeStationForecast(id, horizonDays)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	pagination := ParsePagination(c)
	if pagination.PageSize == 0 {
		pagination.PageSize = 100 // Higher default for forecast points
	}

	forecasts := make([]models.CPODemandForecast, 0, len(points))
	for _, p := range points {
		forecasts = append(forecasts, models.CPODemandForecast{
			Date:          p.Date,
			CPOLocationID: id,
			ForecastKw:    p.ForecastKw,
		})
	}

	// In-memory pagination for computed forecast
	total := len(forecasts)
	start := (pagination.Page - 1) * pagination.PageSize
	end := start + pagination.PageSize
	if start > total {
		start = total
	}
	if end > total {
		end = total
	}

	paginated := forecasts[start:end]
	totalPages := (total + pagination.PageSize - 1) / pagination.PageSize

	c.JSON(http.StatusOK, PaginatedResponse{
		Data: paginated,
		Pagination: PaginationMeta{
			Page:       pagination.Page,
			PageSize:   pagination.PageSize,
			Total:      int64(total),
			TotalPages: totalPages,
		},
	})
}

// --- Slot Availability ---

type SlotInfo struct {
	Time        string  `json:"time"`
	Available   bool    `json:"available"`
	PricePerKwh float64 `json:"price_per_kwh"`
}

type ConnectorSlots struct {
	ConnectorID   string     `json:"connector_id"`
	ConnectorType string     `json:"connector_type"`
	PowerKw       float64    `json:"power_kw"`
	Slots         []SlotInfo `json:"slots"`
}

// GetStationSlots godoc
// @Summary Get charging station slot availability
// @Description Get available time slots for each connector at a charging station on a given date
// @Tags charging-stations
// @Accept json
// @Produce json
// @Param id path int true "Station ID"
// @Param date query string false "Date in YYYY-MM-DD format (defaults to today)"
// @Success 200 {array} ConnectorSlots
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /charging-stations/{id}/slots [get]
func GetStationSlots(c *gin.Context) {
	stationID, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid station ID"})
		return
	}

	// Parse date, default to today
	dateStr := c.Query("date")
	var date time.Time
	if dateStr != "" {
		date, err = time.Parse("2006-01-02", dateStr)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid date format, use YYYY-MM-DD"})
			return
		}
	} else {
		now := time.Now()
		date = time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())
	}

	// Load station with connectors and tariffs
	var loc models.CPOLocation
	if err := database.DB.Preload("EVSEs.Connectors.Tariff").First(&loc, stationID).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Station not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Load bookings for this station's connectors on the given date
	var connectorIDs []string
	for _, evse := range loc.EVSEs {
		for _, conn := range evse.Connectors {
			connectorIDs = append(connectorIDs, conn.ID)
		}
	}

	var bookings []models.Booking
	if len(connectorIDs) > 0 {
		nextDay := date.AddDate(0, 0, 1)
		database.DB.Where("connector_id IN ? AND booking_time >= ? AND booking_time < ? AND status NOT IN ?",
			connectorIDs, date, nextDay, []string{"cancelled"}).
			Find(&bookings)
	}

	// Index bookings by connector_id + time slot
	bookedSlots := map[string]bool{}
	for _, b := range bookings {
		key := fmt.Sprintf("%s_%s", b.ConnectorID, b.BookingTime.Format("15:04"))
		bookedSlots[key] = true
	}

	// Generate slots for each connector (06:00 to 22:00 in 30-min intervals)
	var result []ConnectorSlots
	for _, evse := range loc.EVSEs {
		for _, conn := range evse.Connectors {
			pricePerKwh := 12.0 // default
			if conn.Tariff != nil {
				pricePerKwh = conn.Tariff.BasePricePerKwh
			}

			var slots []SlotInfo
			for hour := 6; hour < 22; hour++ {
				for _, minute := range []int{0, 30} {
					timeStr := fmt.Sprintf("%02d:%02d", hour, minute)
					key := fmt.Sprintf("%s_%s", conn.ID, timeStr)
					slots = append(slots, SlotInfo{
						Time:        timeStr,
						Available:   !bookedSlots[key],
						PricePerKwh: pricePerKwh,
					})
				}
			}

			result = append(result, ConnectorSlots{
				ConnectorID:   conn.ID,
				ConnectorType: conn.ConnectorType,
				PowerKw:       conn.PowerKw,
				Slots:         slots,
			})
		}
	}

	if result == nil {
		result = []ConnectorSlots{}
	}

	c.JSON(http.StatusOK, result)
}
