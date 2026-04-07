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
                // Auth
                v1.POST("/auth/login", handlers.Login)

                v1.GET("/users", handlers.GetUsers)
                v1.GET("/users/:id", handlers.GetUser)
                v1.POST("/users", handlers.CreateUser)
                v1.PUT("/users/:id", handlers.UpdateUser)
                v1.DELETE("/users/:id", handlers.DeleteUser)
                v1.GET("/users/:id/sessions", handlers.GetAllUserSessions)
                v1.GET("/users/:id/compliance-logs", handlers.GetUserComplianceLogs)
                v1.GET("/users/:id/family", handlers.GetFamilyMembers)
                v1.POST("/users/:id/family", handlers.AddFamilyMember)
                v1.DELETE("/users/:id/family/:fid", handlers.DeleteFamilyMember)
                v1.GET("/users/:id/sustainability", handlers.GetSustainabilityScore)
                v1.POST("/users/:id/sustainability", handlers.InitializeSustainabilityScore)
                v1.GET("/users/sustainability/leaderboard", handlers.GetSustainabilityLeaderboard)

                // User Energy Credits
                v1.GET("/users/:id/energy-credits/balance", handlers.GetEnergyCreditBalance)
                v1.GET("/users/:id/energy-credits/ledger", handlers.GetEnergyCreditLedger)
                v1.GET("/users/:id/energy-credits/transfers", handlers.GetEnergyCreditTransfers)
                v1.POST("/users/:id/energy-credits/transfers", handlers.CreateEnergyCreditTransfer)
                v1.POST("/users/:id/energy-credits/sell", handlers.SellEnergyCreditHandler)

                v1.GET("/fleets", handlers.GetFleets)
                v1.GET("/fleets/:id", handlers.GetFleet)
                v1.POST("/fleets", handlers.CreateFleet)
                v1.PUT("/fleets/:id", handlers.UpdateFleet)
                v1.DELETE("/fleets/:id", handlers.DeleteFleet)
                v1.GET("/fleets/:id/vehicles", handlers.GetFleetVehicles)
                v1.GET("/fleets/:id/compliance-logs", handlers.GetFleetComplianceLogs)
                v1.GET("/fleets/:id/analytics", handlers.GetFleetAnalytics)
                v1.GET("/fleets/:id/sessions", handlers.GetFleetSessions)
                v1.GET("/fleets/:id/costs", handlers.GetFleetCosts)
                v1.GET("/fleets/:id/usage", handlers.GetFleetUsage)
                v1.GET("/fleets/:id/alerts", handlers.GetAlerts)
                v1.PATCH("/fleets/:id/alerts/:alert_id/read", handlers.MarkAlertRead)
                v1.PATCH("/fleets/:id/alerts/read-all", handlers.MarkAllAlertsRead)

                v1.GET("/vehicles", handlers.GetVehicles)

                v1.GET("/vehicles/:id", handlers.GetVehicle)
                v1.GET("/vehicles/:id/extended", handlers.GetExtendedVehicle)
                v1.GET("/vehicles/:id/session", handlers.GetVehicleActiveSession)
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
                v1.GET("/charging-stations/:id/ratings", handlers.GetAllStationRatings)
                v1.POST("/charging-stations/:id/issues", handlers.ReportStationIssue)
                v1.GET("/charging-stations/:id/issues", handlers.GetStationIssues)
                v1.GET("/charging-stations/:id/slots", handlers.GetStationSlots)
                v1.GET("/charging-stations/:id/forecast", handlers.GetAllStationForecastPoints)

                v1.GET("/recommendations/:id", handlers.GetRecommendation)
                v1.POST("/recommendations", handlers.CreateRecommendation)
                v1.PUT("/recommendations/:id", handlers.UpdateRecommendation)
                v1.DELETE("/recommendations/:id", handlers.DeleteRecommendation)

                v1.GET("/bookings", handlers.GetBookings)
                v1.GET("/bookings/:id", handlers.GetBooking)
                v1.POST("/bookings", handlers.CreateBooking)
                v1.PUT("/bookings/:id", handlers.UpdateBooking)
                v1.DELETE("/bookings/:id", handlers.DeleteBooking)
                v1.POST("/bookings/:id/cancel", handlers.CancelBooking)
                v1.GET("/bookings/:id/session", handlers.GetSessionByBookingID)

                v1.GET("/sessions", handlers.GetSessions)
                v1.GET("/sessions/:id", handlers.GetSession)
                v1.POST("/sessions", handlers.CreateSession)
                v1.PATCH("/sessions/:id/start", handlers.StartSessionByID)
                v1.PATCH("/sessions/:id/stop", handlers.StopSession)

                v1.GET("/energy-sources", handlers.GetEnergySources)

                // CPO analytics & pricing (for CPO dashboard screens)
                v1.GET("/cpo/dashboard-analytics", handlers.GetCpoDashboardAnalytics)
                v1.GET("/cpo/performance-analytics", handlers.GetCpoPerformanceAnalytics)
                v1.GET("/cpo/revenue-analytics", handlers.GetCpoRevenueAnalytics)
                v1.GET("/cpo/bookings-analytics", handlers.GetCpoBookingsAnalytics)
                v1.GET("/cpo/pricing-base", handlers.GetCpoPricingBase)

                discom := v1.Group("/discoms/:discom_id")
                {
                        discom.GET("/dashboard", handlers.GetDiscomDashboard)
                        discom.GET("/power-generation", handlers.GetAllDiscomPowerGenerationRecords)
                        discom.GET("/consumption", handlers.GetAllDiscomConsumptionRecords)
                        discom.GET("/revenue", handlers.GetAllDiscomRevenueRecords)
                        discom.GET("/demand-forecast", handlers.GetAllDiscomDemandForecasts)

                        // Consolidated Grid APIs
                        discom.GET("/grid-locations", handlers.GetGridLocations)
                        discom.GET("/grid-locations/:id", handlers.GetGridLocation)
                        discom.POST("/grid-locations", handlers.CreateGridLocation)
                        discom.PUT("/grid-locations/:id", handlers.UpdateGridLocation)
                        discom.DELETE("/grid-locations/:id", handlers.DeleteGridLocation)

                        discom.GET("/grid-tariffs", handlers.GetGridTariffs)
                        discom.GET("/grid-tariffs/:id", handlers.GetGridTariff)
                        discom.POST("/grid-tariffs", handlers.CreateGridTariff)
                        discom.PUT("/grid-tariffs/:id", handlers.UpdateGridTariff)
                        discom.DELETE("/grid-tariffs/:id", handlers.DeleteGridTariff)
                        discom.GET("/grid-pricing-logs", handlers.GetGridPricingChangeLogs)
                }

        }

        return r
}
