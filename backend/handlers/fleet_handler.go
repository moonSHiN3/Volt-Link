package handlers

import (
        "net/http"

        "github.com/gin-gonic/gin"
        "gorm.io/gorm"

        "voltlink-backend/database"
        "voltlink-backend/models"
)

func GetFleets(c *gin.Context) {
        var fleets []models.Fleet
        if err := database.DB.Preload("Manager").Find(&fleets).Error; err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }
        c.JSON(http.StatusOK, fleets)
}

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

func DeleteFleet(c *gin.Context) {
        id := c.Param("id")
        if err := database.DB.Delete(&models.Fleet{}, "id = ?", id).Error; err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }
        c.JSON(http.StatusOK, gin.H{"message": "Fleet deleted"})
}

func GetFleetVehicles(c *gin.Context) {
        fleetId := c.Param("id")

        var vehicles []models.Vehicle
        if err := database.DB.Where("fleet_id = ?", fleetId).Find(&vehicles).Error; err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }
        c.JSON(http.StatusOK, vehicles)
}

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
        }
        c.JSON(http.StatusOK, analytics)
}

func GetFleetSessions(c *gin.Context) {
        fleetId := c.Param("id")

        var sessions []models.Session
        query := database.DB.Where("fleet_id = ?", fleetId)

        if status := c.Query("status"); status != "" {
                query = query.Where("status = ?", status)
        }

        if err := query.Order("start_time DESC").Find(&sessions).Error; err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }
        c.JSON(http.StatusOK, sessions)
}
