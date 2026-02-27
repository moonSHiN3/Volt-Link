package routes

import (
	"github.com/gin-gonic/gin"

	"voltlink-backend/handlers"

	swaggerFiles "github.com/swaggo/files"
	ginSwagger "github.com/swaggo/gin-swagger"
)

func SetupRouter() *gin.Engine {
	r := gin.Default()

	r.Use(func(c *gin.Context) {
		c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}
		c.Next()
	})

	r.GET("/api/v1/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok", "service": "voltlink-api"})
	})

	r.GET("/api/v1/swagger/*any", ginSwagger.WrapHandler(swaggerFiles.Handler))

	v1 := r.Group("/api/v1")
	{
		v1.GET("/users", handlers.GetUsers)
		v1.GET("/users/:id", handlers.GetUser)
		v1.POST("/users", handlers.CreateUser)
		v1.PUT("/users/:id", handlers.UpdateUser)
		v1.DELETE("/users/:id", handlers.DeleteUser)
		v1.GET("/drivers", handlers.GetDrivers)

		v1.GET("/fleets", handlers.GetFleets)
		v1.GET("/fleets/:id", handlers.GetFleet)
		v1.POST("/fleets", handlers.CreateFleet)
		v1.PUT("/fleets/:id", handlers.UpdateFleet)
		v1.DELETE("/fleets/:id", handlers.DeleteFleet)
		v1.GET("/fleets/:id/vehicles", handlers.GetFleetVehicles)
		v1.GET("/fleets/:id/analytics", handlers.GetFleetAnalytics)
		v1.GET("/fleets/:id/sessions", handlers.GetFleetSessions)

		v1.GET("/vehicles", handlers.GetVehicles)
		v1.GET("/vehicles/extended", handlers.GetExtendedVehicles)
		v1.GET("/vehicles/:id", handlers.GetVehicle)
		v1.POST("/vehicles", handlers.CreateVehicle)
		v1.PUT("/vehicles/:id", handlers.UpdateVehicle)
		v1.DELETE("/vehicles/:id", handlers.DeleteVehicle)
		v1.GET("/vehicles/:id/recommendations", handlers.GetVehicleRecommendations)

		v1.GET("/charging-stations", handlers.GetChargingStations)
		v1.GET("/charging-stations/:id", handlers.GetChargingStation)
		v1.POST("/charging-stations", handlers.CreateStation)
		v1.PUT("/charging-stations/:id", handlers.UpdateStation)
		v1.DELETE("/charging-stations/:id", handlers.DeleteStation)
		v1.POST("/charging-stations/:id/ratings", handlers.CreateStationRating)
		v1.GET("/charging-stations/:id/ratings", handlers.GetStationRatings)
		v1.POST("/charging-stations/:id/issues", handlers.ReportStationIssue)
		v1.GET("/charging-stations/:id/issues", handlers.GetStationIssues)
		v1.GET("/charging-stations/:id/rates", handlers.GetStationRates)
		v1.GET("/charging-stations/:id/forecast", handlers.GetStationForecast)

		v1.GET("/sessions", handlers.GetSessions)
		v1.GET("/sessions/:id", handlers.GetSession)
		v1.POST("/sessions", handlers.CreateSession)
		v1.PUT("/sessions/:id", handlers.UpdateSession)
		v1.DELETE("/sessions/:id", handlers.DeleteSession)

		v1.GET("/recommendations", handlers.GetRecommendations)
		v1.GET("/recommendations/:id", handlers.GetRecommendation)
		v1.POST("/recommendations", handlers.CreateRecommendation)
		v1.PUT("/recommendations/:id", handlers.UpdateRecommendation)
		v1.DELETE("/recommendations/:id", handlers.DeleteRecommendation)

		v1.GET("/bookings", handlers.GetBookings)
		v1.GET("/bookings/:id", handlers.GetBooking)
		v1.POST("/bookings", handlers.CreateBooking)
		v1.PUT("/bookings/:id", handlers.UpdateBooking)
		v1.DELETE("/bookings/:id", handlers.DeleteBooking)

		v1.GET("/grid-locations", handlers.GetGridLocations)
		v1.GET("/grid-locations/:id", handlers.GetGridLocation)
		v1.POST("/grid-locations", handlers.CreateGridLocation)
		v1.PUT("/grid-locations/:id", handlers.UpdateGridLocation)
		v1.DELETE("/grid-locations/:id", handlers.DeleteGridLocation)

		v1.GET("/grid-tariffs", handlers.GetGridTariffs)
		v1.GET("/grid-tariffs/:id", handlers.GetGridTariff)
		v1.POST("/grid-tariffs", handlers.CreateGridTariff)
		v1.PUT("/grid-tariffs/:id", handlers.UpdateGridTariff)
		v1.DELETE("/grid-tariffs/:id", handlers.DeleteGridTariff)
		v1.GET("/grid-pricing-logs", handlers.GetGridPricingChangeLogs)

		v1.GET("/energy-sources", handlers.GetEnergySources)
		v1.GET("/energy-sources/:id", handlers.GetEnergySource)
		v1.POST("/energy-sources", handlers.CreateEnergySource)

		v1.GET("/energy-credit-accounts", handlers.GetEnergyCreditAccounts)
		v1.GET("/energy-credit-accounts/:id", handlers.GetEnergyCreditAccount)

		v1.GET("/cpo-consumption", handlers.GetCPOConsumption)

		v1.GET("/driver-compliance-logs", handlers.GetDriverComplianceLogs)

		v1.GET("/analytics/costs", handlers.GetAnalyticsCosts)
		v1.GET("/analytics/usage", handlers.GetAnalyticsUsage)
		v1.GET("/alerts", handlers.GetAlerts)
		v1.PATCH("/alerts/:id/read", handlers.MarkAlertRead)
		v1.PATCH("/alerts/read-all", handlers.MarkAllAlertsRead)

		discom := v1.Group("/discom")
		{
			discom.GET("/dashboard", handlers.GetDiscomDashboard)
			discom.GET("/power-generation", handlers.GetDiscomPowerGeneration)
			discom.GET("/consumption", handlers.GetDiscomConsumption)
			discom.GET("/revenue", handlers.GetDiscomRevenue)
			discom.GET("/demand-forecast", handlers.GetDiscomDemandForecast)
			discom.GET("/credits", handlers.GetDiscomCredits)
		}

		// B2C Customer APIs
		b2c := v1.Group("/b2c")
		{
			// Profile & Family
			b2c.GET("/users/:id/profile", handlers.GetB2CProfile)
			b2c.GET("/users/:id/family", handlers.GetFamilyMembers)
			b2c.POST("/users/:id/family", handlers.AddFamilyMember)
			b2c.DELETE("/users/:id/family/:fid", handlers.DeleteFamilyMember)

			// Sustainability
			b2c.GET("/users/:id/sustainability", handlers.GetSustainabilityScore)

			// Live Session
			b2c.GET("/users/:id/active-session", handlers.GetActiveSession)

			// Credits
			b2c.GET("/users/:id/credits", handlers.GetUserCredits)
			b2c.POST("/credits/transfer", handlers.TransferCredits)
			b2c.POST("/credits/sell", handlers.SellCredits)
			b2c.POST("/credits/earn", handlers.EarnCredits)

			// Live Rates
			b2c.GET("/live-rates", handlers.GetLiveRates)

			// Bookings
			b2c.POST("/bookings/:id/cancel", handlers.CancelBooking)

			// V2G
			b2c.POST("/v2g/sessions", handlers.CreateV2GSession)

		}
	}

	return r
}
