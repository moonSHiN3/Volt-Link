package handlers

import (
        "net/http"

        "github.com/gin-gonic/gin"
        "gorm.io/gorm"

        "voltlink-backend/database"
        "voltlink-backend/models"
)

// GetFleets godoc
// @Summary List fleets
// @Description Get a list of all fleets
// @Tags fleet
// @Accept json
// @Produce json
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} PaginatedResponse
// @Failure 500 {object} map[string]string
// @Router /fleets [get]
func GetFleets(c *gin.Context) {
        var fleets []models.Fleet
        query := database.DB.Model(&models.Fleet{}).Preload("Manager")

        resp, err := Paginate(query, ParsePagination(c), &fleets)
        if err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }
        c.JSON(http.StatusOK, resp)
}

// GetFleet godoc
// @Summary Get a fleet
// @Description Get a single fleet by ID
// @Tags fleet
// @Accept json
// @Produce json
// @Param id path string true "Fleet ID"
// @Success 200 {object} models.Fleet
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /fleets/{id} [get]
func GetFleet(c *gin.Context) {
        id := c.Param("id")

        var fleet models.Fleet
        if err := database.DB.Preload("Manager").Preload("Vehicles").First(&fleet, "id = ?", id).Error; err != nil {
                if err == gorm.ErrRecordNotFound {
                        c.JSON(http.StatusNotFound, gin.H{"error": "Fleet not found"})
                        return
                }
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }
        c.JSON(http.StatusOK, fleet)
}

// CreateFleet godoc
// @Summary Create a fleet
// @Description Create a new fleet
// @Tags fleet
// @Accept json
// @Produce json
// @Param fleet body models.Fleet true "Fleet object"
// @Success 201 {object} models.Fleet
// @Failure 400 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /fleets [post]
func CreateFleet(c *gin.Context) {
        var fleet models.Fleet
        if err := c.ShouldBindJSON(&fleet); err != nil {
                c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
                return
        }

        if err := database.DB.Create(&fleet).Error; err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }
        c.JSON(http.StatusCreated, fleet)
}

// UpdateFleet godoc
// @Summary Update a fleet
// @Description Update an existing fleet by ID
// @Tags fleet
// @Accept json
// @Produce json
// @Param id path string true "Fleet ID"
// @Param fleet body models.Fleet true "Updated fleet object"
// @Success 200 {object} models.Fleet
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /fleets/{id} [put]
func UpdateFleet(c *gin.Context) {
        id := c.Param("id")

        var fleet models.Fleet
        if err := database.DB.First(&fleet, "id = ?", id).Error; err != nil {
                if err == gorm.ErrRecordNotFound {
                        c.JSON(http.StatusNotFound, gin.H{"error": "Fleet not found"})
                        return
                }
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }

        var input models.Fleet
        if err := c.ShouldBindJSON(&input); err != nil {
                c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
                return
        }

        database.DB.Model(&fleet).Updates(input)
        c.JSON(http.StatusOK, fleet)
}

// DeleteFleet godoc
// @Summary Delete a fleet
// @Description Delete a fleet by ID
// @Tags fleet
// @Accept json
// @Produce json
// @Param id path string true "Fleet ID"
// @Success 200 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /fleets/{id} [delete]
func DeleteFleet(c *gin.Context) {
        id := c.Param("id")
        if err := database.DB.Delete(&models.Fleet{}, "id = ?", id).Error; err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }
        c.JSON(http.StatusOK, gin.H{"message": "Fleet deleted"})
}

// GetFleetComplianceLogs godoc
// @Summary List fleet driver compliance logs
// @Description Get a list of driver compliance logs for vehicles belonging to a fleet
// @Tags fleet
// @Accept json
// @Produce json
// @Param id path string true "Fleet ID"
// @Param status query string false "Filter by compliance status (e.g., accepted, declined, pending)"
// @Param start_date query string false "Start Date (ISO 8601 or YYYY-MM-DD)"
// @Param end_date query string false "End Date (ISO 8601 or YYYY-MM-DD)"
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} PaginatedResponse
// @Failure 500 {object} map[string]string
// @Router /fleets/{id}/compliance-logs [get]
func GetFleetComplianceLogs(c *gin.Context) {
        fleetId := c.Param("id")

        var logs []models.DriverComplianceLog
        query := database.DB.Model(&models.DriverComplianceLog{}).
                Joins("JOIN vehicles ON vehicles.id = driver_compliance_logs.vehicle_id").
                Where("vehicles.fleet_id = ?", fleetId).
                Preload("User").
                Preload("Vehicle").
                Preload("Recommendation").
                Preload("Recommendation.EVSE")

        if status := c.Query("status"); status != "" {
                query = query.Where("driver_compliance_logs.compliance_status = ?", status)
        }

        if startDate := c.Query("start_date"); startDate != "" {
                query = query.Where("driver_compliance_logs.created_at >= ?", startDate)
        }

        if endDate := c.Query("end_date"); endDate != "" {
                query = query.Where("driver_compliance_logs.created_at <= ?", endDate)
        }

        query = query.Order("driver_compliance_logs.created_at DESC")

        resp, err := Paginate(query, ParsePagination(c), &logs)
        if err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }
        c.JSON(http.StatusOK, resp)
}

// GetFleetVehicles godoc
// @Summary List fleet vehicles
// @Description Get a list of vehicles in a fleet with optional filters for maintenance and battery status
// @Tags fleet
// @Accept json
// @Produce json
// @Param id path string true "Fleet ID"
// @Param maintenance query string false "Filter by maintenance status (e.g., critical)"
// @Param battery query string false "Filter by battery status (e.g., low)"
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} PaginatedResponse
// @Failure 500 {object} map[string]string
// @Router /fleets/{id}/vehicles [get]
func GetFleetVehicles(c *gin.Context) {
        fleetId := c.Param("id")

        var vehicles []models.Vehicle
        query := database.DB.Model(&models.Vehicle{}).Where("fleet_id = ?", fleetId)

        // Apply filters
        if maintenance := c.Query("maintenance"); maintenance == "critical" {
                query = query.Where("status = ?", "maintenance")
        }

        if battery := c.Query("battery"); battery == "low" {
                query = query.Where("current_soc <= ?", 20)
        }

        resp, err := Paginate(query, ParsePagination(c), &vehicles)
        if err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }
        c.JSON(http.StatusOK, resp)
}

// GetFleetAnalytics godoc
// @Summary Get fleet analytics
// @Description Get analytics data for a fleet
// @Tags fleet
// @Accept json
// @Produce json
// @Param id path string true "Fleet ID"
// @Success 200 {object} map[string]interface{}
// @Failure 500 {object} map[string]string
// @Router /fleets/{id}/analytics [get]
func GetFleetAnalytics(c *gin.Context) {
        fleetId := c.Param("id")

        var totalVehicles int64
        var activeVehicles int64
        var chargingVehicles int64
        var maintenanceVehicles int64
        var idleVehicles int64

        database.DB.Model(&models.Vehicle{}).Where("fleet_id = ?", fleetId).Count(&totalVehicles)
        database.DB.Model(&models.Vehicle{}).Where("fleet_id = ? AND status = ?", fleetId, "active").Count(&activeVehicles)
        database.DB.Model(&models.Vehicle{}).Where("fleet_id = ? AND status = ?", fleetId, "charging").Count(&chargingVehicles)
        database.DB.Model(&models.Vehicle{}).Where("fleet_id = ? AND status = ?", fleetId, "maintenance").Count(&maintenanceVehicles)
        database.DB.Model(&models.Vehicle{}).Where("fleet_id = ? AND status = ?", fleetId, "idle").Count(&idleVehicles)

        var avgSoc float64
        database.DB.Model(&models.Vehicle{}).Where("fleet_id = ?", fleetId).Select("COALESCE(AVG(current_soc), 0)").Scan(&avgSoc)

        var lowBatteryCount int64
        database.DB.Model(&models.Vehicle{}).Where("fleet_id = ? AND current_soc < 20", fleetId).Count(&lowBatteryCount)

        var todayCost float64
        database.DB.Model(&models.Session{}).Where("fleet_id = ? AND DATE(start_time) = CURRENT_DATE", fleetId).Select("COALESCE(SUM(total_cost), 0)").Scan(&todayCost)

        var monthlyCost float64
        database.DB.Model(&models.Session{}).Where("fleet_id = ? AND start_time >= DATE_TRUNC('month', CURRENT_DATE)", fleetId).Select("COALESCE(SUM(total_cost), 0)").Scan(&monthlyCost)

        var totalEnergyKwh float64
        database.DB.Model(&models.Session{}).Where("fleet_id = ? AND status = ?", fleetId, "completed").Select("COALESCE(SUM(kwh), 0)").Scan(&totalEnergyKwh)

        var completedSessionsCount int64
        database.DB.Model(&models.Session{}).Where("fleet_id = ? AND status = ?", fleetId, "completed").Count(&completedSessionsCount)

        avgEnergyPerSession := 0.0
        if completedSessionsCount > 0 {
                avgEnergyPerSession = totalEnergyKwh / float64(completedSessionsCount)
        }
        peakCapacity := 60.0
        gridLoadFactor := avgEnergyPerSession / peakCapacity

        analytics := gin.H{
                "fleet_id":              fleetId,
                "total_vehicles":        totalVehicles,
                "active_vehicles":       activeVehicles,
                "charging_vehicles":     chargingVehicles,
                "maintenance_vehicles":  maintenanceVehicles,
                "idle_vehicles":         idleVehicles,
                "low_battery_vehicles":  lowBatteryCount,
                "average_soc":           avgSoc,
                "today_charging_cost":   todayCost,
                "monthly_charging_cost": monthlyCost,
                "cost_savings_vs_peak":  monthlyCost * 0.15,
                "total_energy_kwh":      totalEnergyKwh,
                "grid_load_factor":      gridLoadFactor,
        }
        c.JSON(http.StatusOK, analytics)
}

// GetFleetSessions godoc
// @Summary List fleet sessions
// @Description Get a list of charging sessions for a fleet, optionally filtered by status and vehicle
// @Tags fleet
// @Accept json
// @Produce json
// @Param id path string true "Fleet ID"
// @Param status query string false "Filter by status (e.g., active, completed)"
// @Param vehicle_id query string false "Filter by vehicle ID"
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} PaginatedResponse
// @Failure 500 {object} map[string]string
// @Router /fleets/{id}/sessions [get]
func GetFleetSessions(c *gin.Context) {
        fleetId := c.Param("id")

        var sessions []models.Session
        query := database.DB.Model(&models.Session{}).Preload("Vehicle").Where("fleet_id = ?", fleetId)

        if status := c.Query("status"); status != "" {
                query = query.Where("status = ?", status)
        }

        if vehicleID := c.Query("vehicle_id"); vehicleID != "" {
                query = query.Where("vehicle_id = ?", vehicleID)
        }

        if startDate := c.Query("start_date"); startDate != "" {
                query = query.Where("start_time >= ?", startDate)
        }

        if endDate := c.Query("end_date"); endDate != "" {
                query = query.Where("start_time <= ?", endDate)
        }

        query = query.Order("start_time DESC")

        resp, err := Paginate(query, ParsePagination(c), &sessions)
        if err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }
        c.JSON(http.StatusOK, resp)
}

// GetFleetCosts godoc
// @Summary Get fleet costs
// @Description Get cost analytics data for a specific fleet
// @Tags fleet
// @Accept json
// @Produce json
// @Param id path string true "Fleet ID"
// @Param start_date query string false "Start Date (YYYY-MM-DD)"
// @Param end_date query string false "End Date (YYYY-MM-DD)"
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} PaginatedResponse
// @Failure 500 {object} map[string]string
// @Router /fleets/{id}/costs [get]
func GetFleetCosts(c *gin.Context) {
        fleetID := c.Param("id")
        startDate := c.Query("start_date")
        endDate := c.Query("end_date")

        var costs []models.CostDataPoint
        query := database.DB.Model(&models.CostDataPoint{}).Where("fleet_id = ?", fleetID)

        if startDate != "" {
                query = query.Where("date >= ?", startDate)
        }
        if endDate != "" {
                query = query.Where("date <= ?", endDate)
        }

        resp, err := Paginate(query, ParsePagination(c), &costs)
        if err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }
        c.JSON(http.StatusOK, resp)
}

// GetFleetUsage godoc
// @Summary Get fleet usage
// @Description Get usage analytics data for a specific fleet
// @Tags fleet
// @Accept json
// @Produce json
// @Param id path string true "Fleet ID"
// @Param start_date query string false "Start Date (YYYY-MM-DD)"
// @Param end_date query string false "End Date (YYYY-MM-DD)"
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} PaginatedResponse
// @Failure 500 {object} map[string]string
// @Router /fleets/{id}/usage [get]
func GetFleetUsage(c *gin.Context) {
        fleetID := c.Param("id")
        // Usage is hourly, but filtering by date is common
        startDate := c.Query("start_date")
        endDate := c.Query("end_date")

        var usage []models.UsageDataPoint
        query := database.DB.Model(&models.UsageDataPoint{}).Where("fleet_id = ?", fleetID)

        if startDate != "" {
                // Assuming date is in standard format and comparison handles substrings effectively.
                query = query.Where("date >= ?", startDate)
        }
        if endDate != "" {
                query = query.Where("date <= ?", endDate)
        }

        resp, err := Paginate(query, ParsePagination(c), &usage)
        if err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }
        c.JSON(http.StatusOK, resp)
}
