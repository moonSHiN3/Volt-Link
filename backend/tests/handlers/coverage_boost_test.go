package handlers_test

import (
        "net/http"
        "strconv"
        "testing"

        "github.com/gin-gonic/gin"

        "voltlink-backend/database"
        "voltlink-backend/handlers"
        "voltlink-backend/models"
        "voltlink-backend/tests/helpers"
)

func TestCreateStationRating_SuccessWithComment(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "rater", Email: "rater@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)
        loc := models.CPOLocation{Name: "Rate Station", City: "Test", Country: "IN", Latitude: 12.0, Longitude: 77.0, OperatorID: "OP-R"}
        database.DB.Create(&loc)

        body := []byte(`{"user_id": ` + strconv.FormatInt(user.ID, 10) + `, "rating": 4, "comment": "Good station"}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/charging-stations/"+strconv.FormatInt(loc.ID, 10)+"/ratings", body)
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(loc.ID, 10)}}

        handlers.CreateStationRating(c)

        if w.Code != http.StatusCreated {
                t.Fatalf("expected 201, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestCreateStationRating_InvalidStationID(t *testing.T) {
        helpers.SetupTestDB(t)
        body := []byte(`{"user_id": 1, "rating": 4}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/charging-stations/invalid/ratings", body)
        c.Params = gin.Params{{Key: "id", Value: "invalid"}}

        handlers.CreateStationRating(c)

        if w.Code != http.StatusBadRequest {
                t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetAllStationRatings_InvalidStationID(t *testing.T) {
        helpers.SetupTestDB(t)
        c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/charging-stations/invalid/ratings", nil)
        c.Params = gin.Params{{Key: "id", Value: "invalid"}}

        handlers.GetAllStationRatings(c)

        if w.Code != http.StatusBadRequest {
                t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetAllStationRatings_WithRatings(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "rated-user", Email: "rated@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)
        loc := models.CPOLocation{Name: "Rated Station", City: "Test", Country: "IN", Latitude: 12.0, Longitude: 77.0, OperatorID: "OP-RATED"}
        database.DB.Create(&loc)

        database.DB.Create(&models.StationRating{UserID: user.ID, StationID: loc.ID, Rating: 5, Comment: "Excellent"})
        database.DB.Create(&models.StationRating{UserID: user.ID, StationID: loc.ID, Rating: 3, Comment: "OK"})

        c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/charging-stations/"+strconv.FormatInt(loc.ID, 10)+"/ratings", nil)
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(loc.ID, 10)}}

        handlers.GetAllStationRatings(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestReportStationIssue_InvalidStationID(t *testing.T) {
        helpers.SetupTestDB(t)
        body := []byte(`{"user_id": 1, "issue_type": "not_working", "description": "broken"}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/charging-stations/invalid/issues", body)
        c.Params = gin.Params{{Key: "id", Value: "invalid"}}

        handlers.ReportStationIssue(c)

        if w.Code != http.StatusBadRequest {
                t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestReportStationIssue_BadBody(t *testing.T) {
        helpers.SetupTestDB(t)
        loc := models.CPOLocation{Name: "Issue Station", City: "Test", Country: "IN", Latitude: 12.0, Longitude: 77.0, OperatorID: "OP-ISS"}
        database.DB.Create(&loc)

        body := []byte(`{"description": "missing required fields"}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/charging-stations/"+strconv.FormatInt(loc.ID, 10)+"/issues", body)
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(loc.ID, 10)}}

        handlers.ReportStationIssue(c)

        if w.Code != http.StatusBadRequest {
                t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetStationIssues_InvalidStationID(t *testing.T) {
        helpers.SetupTestDB(t)
        c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/charging-stations/invalid/issues", nil)
        c.Params = gin.Params{{Key: "id", Value: "invalid"}}

        handlers.GetStationIssues(c)

        if w.Code != http.StatusBadRequest {
                t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetStationIssues_WithStatusFilter(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "issue-filter", Email: "issue-filter@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)
        loc := models.CPOLocation{Name: "Filter Station", City: "Test", Country: "IN", Latitude: 12.0, Longitude: 77.0, OperatorID: "OP-FLT"}
        database.DB.Create(&loc)

        database.DB.Create(&models.StationIssueReport{UserID: user.ID, StationID: loc.ID, IssueType: "not_working", Description: "broken", Status: "open"})
        database.DB.Create(&models.StationIssueReport{UserID: user.ID, StationID: loc.ID, IssueType: "billing_issue", Description: "overcharged", Status: "resolved"})

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/charging-stations/"+strconv.FormatInt(loc.ID, 10)+"/issues", map[string]string{"status": "resolved"})
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(loc.ID, 10)}}

        handlers.GetStationIssues(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetEnergySources_ActiveFilter(t *testing.T) {
        helpers.SetupTestDB(t)
        database.DB.Create(&models.EnergySource{ID: "ES-ACT1", Name: "Solar", Category: "renewable", IsActive: true})
        database.DB.Create(&models.EnergySource{ID: "ES-ACT2", Name: "Grid", Category: "non-renewable", IsActive: false})

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/energy-sources", map[string]string{"active": "true"})

        handlers.GetEnergySources(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetFleetSessions_WithAllFilters(t *testing.T) {
        helpers.SetupTestDB(t)
        fleet := models.Fleet{ID: "FLEET-FILT", Name: "Filter Fleet"}
        database.DB.Create(&fleet)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/fleets/FLEET-FILT/sessions", map[string]string{
                "status":     "active",
                "vehicle_id": "1",
                "start_date": "2026-01-01T00:00:00Z",
                "end_date":   "2026-12-31T23:59:59Z",
        })
        c.Params = gin.Params{{Key: "id", Value: "FLEET-FILT"}}

        handlers.GetFleetSessions(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetFleetCosts_WithDateRange(t *testing.T) {
        helpers.SetupTestDB(t)
        fleet := models.Fleet{ID: "FLEET-COST", Name: "Cost Fleet"}
        database.DB.Create(&fleet)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/fleets/FLEET-COST/costs", map[string]string{
                "start_date": "2026-01-01",
                "end_date":   "2026-12-31",
        })
        c.Params = gin.Params{{Key: "id", Value: "FLEET-COST"}}

        handlers.GetFleetCosts(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetFleetUsage_NoFilters(t *testing.T) {
        helpers.SetupTestDB(t)
        fleet := models.Fleet{ID: "FLEET-USG", Name: "Usage Fleet"}
        database.DB.Create(&fleet)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/fleets/FLEET-USG/usage", map[string]string{"page": "1"})
        c.Params = gin.Params{{Key: "id", Value: "FLEET-USG"}}

        handlers.GetFleetUsage(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetFleetVehicles_WithFleet(t *testing.T) {
        helpers.SetupTestDB(t)
        fleet := models.Fleet{ID: "FLEET-VEH", Name: "Vehicle Fleet"}
        database.DB.Create(&fleet)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/fleets/FLEET-VEH/vehicles", map[string]string{"page": "1"})
        c.Params = gin.Params{{Key: "id", Value: "FLEET-VEH"}}

        handlers.GetFleetVehicles(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestDeleteVehicle_InvalidIDReturnsOK(t *testing.T) {
        helpers.SetupTestDB(t)
        c, w := helpers.NewGinTestContext(http.MethodDelete, "/api/v1/vehicles/invalid", nil)
        c.Params = gin.Params{{Key: "id", Value: "invalid"}}

        handlers.DeleteVehicle(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetUserComplianceLogs_WithInvalidID(t *testing.T) {
        helpers.SetupTestDB(t)
        c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/invalid/compliance-logs", nil)
        c.Params = gin.Params{{Key: "id", Value: "invalid"}}

        handlers.GetUserComplianceLogs(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestDeleteRecommendation_MissingRecord(t *testing.T) {
        helpers.SetupTestDB(t)
        c, w := helpers.NewGinTestContext(http.MethodDelete, "/api/v1/recommendations/99999", nil)
        c.Params = gin.Params{{Key: "id", Value: "99999"}}

        handlers.DeleteRecommendation(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestDeleteRecommendation_WithStringID(t *testing.T) {
        helpers.SetupTestDB(t)
        c, w := helpers.NewGinTestContext(http.MethodDelete, "/api/v1/recommendations/invalid", nil)
        c.Params = gin.Params{{Key: "id", Value: "invalid"}}

        handlers.DeleteRecommendation(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetFleets_WithNameFilter(t *testing.T) {
        helpers.SetupTestDB(t)
        database.DB.Create(&models.Fleet{ID: "FLEET-NF1", Name: "Alpha Fleet"})
        database.DB.Create(&models.Fleet{ID: "FLEET-NF2", Name: "Beta Fleet"})

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/fleets", map[string]string{"name": "Alpha"})

        handlers.GetFleets(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetAllDiscomPowerGeneration_WithDateFilter(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/discoms/DISCOM001/power-generation", map[string]string{
                "start_date": "2026-01-01",
                "end_date":   "2026-12-31",
        })
        c.Params = gin.Params{{Key: "discom_id", Value: "DISCOM001"}}

        handlers.GetAllDiscomPowerGenerationRecords(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetAllDiscomConsumption_WithFilters(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/discoms/DISCOM001/consumption", map[string]string{
                "start_date":  "2026-01-01",
                "end_date":    "2026-12-31",
                "station_id":  "1",
                "time_of_day": "peak",
        })
        c.Params = gin.Params{{Key: "discom_id", Value: "DISCOM001"}}

        handlers.GetAllDiscomConsumptionRecords(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetAllDiscomRevenue_WithFilters(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/discoms/DISCOM001/revenue", map[string]string{
                "start_date": "2026-01-01",
                "end_date":   "2026-12-31",
                "category":   "ev_charging",
        })
        c.Params = gin.Params{{Key: "discom_id", Value: "DISCOM001"}}

        handlers.GetAllDiscomRevenueRecords(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetAllDiscomDemandForecasts_WithFilters(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/discoms/DISCOM001/demand-forecast", map[string]string{
                "start_date":    "2026-01-01",
                "end_date":      "2026-12-31",
                "forecast_type": "load",
        })
        c.Params = gin.Params{{Key: "discom_id", Value: "DISCOM001"}}

        handlers.GetAllDiscomDemandForecasts(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetGridLocations_WithNameFilter(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/discoms/DISCOM001/grid-locations", map[string]string{"name": "Substation"})
        c.Params = gin.Params{{Key: "discom_id", Value: "DISCOM001"}}

        handlers.GetGridLocations(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestDeleteGridLocation_MissingRecord(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContext(http.MethodDelete, "/api/v1/discoms/DISCOM001/grid-locations/99999", nil)
        c.Params = gin.Params{{Key: "discom_id", Value: "DISCOM001"}, {Key: "id", Value: "99999"}}

        handlers.DeleteGridLocation(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestDeleteGridTariff_MissingRecord(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContext(http.MethodDelete, "/api/v1/discoms/DISCOM001/grid-tariffs/99999", nil)
        c.Params = gin.Params{{Key: "discom_id", Value: "DISCOM001"}, {Key: "id", Value: "99999"}}

        handlers.DeleteGridTariff(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetAlerts_WithTypeFilter(t *testing.T) {
        helpers.SetupTestDB(t)
        fleet := models.Fleet{ID: "FLEET-ALT2", Name: "Alert Fleet 2"}
        database.DB.Create(&fleet)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/fleets/FLEET-ALT2/alerts", map[string]string{"type": "warning", "is_read": "false"})
        c.Params = gin.Params{{Key: "id", Value: "FLEET-ALT2"}}

        handlers.GetAlerts(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestMarkAlertRead_NotFoundByID(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContext(http.MethodPatch, "/api/v1/fleets/FLEET001/alerts/99999/read", nil)
        c.Params = gin.Params{{Key: "id", Value: "FLEET001"}, {Key: "alert_id", Value: "99999"}}

        handlers.MarkAlertRead(c)

        if w.Code != http.StatusNotFound {
                t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetFleetVehicles_WithMaintenanceFilter(t *testing.T) {
        helpers.SetupTestDB(t)
        fleet := models.Fleet{ID: "FLEET-MNT", Name: "Maint Fleet"}
        database.DB.Create(&fleet)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/fleets/FLEET-MNT/vehicles", map[string]string{"maintenance": "critical"})
        c.Params = gin.Params{{Key: "id", Value: "FLEET-MNT"}}

        handlers.GetFleetVehicles(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetFleetVehicles_WithBatteryFilter(t *testing.T) {
        helpers.SetupTestDB(t)
        fleet := models.Fleet{ID: "FLEET-BAT", Name: "Battery Fleet"}
        database.DB.Create(&fleet)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/fleets/FLEET-BAT/vehicles", map[string]string{"battery": "low"})
        c.Params = gin.Params{{Key: "id", Value: "FLEET-BAT"}}

        handlers.GetFleetVehicles(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetBookings_WithMultipleFilters(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/bookings", map[string]string{
                "user_id":    "1",
                "status":     "pending",
                "station_id": "1",
                "start_date": "2026-01-01",
                "end_date":   "2026-12-31",
        })

        handlers.GetBookings(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetGridPricingChangeLogs_Empty(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/discoms/DISCOM001/grid-pricing-logs", map[string]string{"page": "1"})
        c.Params = gin.Params{{Key: "discom_id", Value: "DISCOM001"}}

        handlers.GetGridPricingChangeLogs(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetGridPricingChangeLogs_WithDateFilter(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/discoms/DISCOM001/grid-pricing-logs", map[string]string{
                "start_date": "2026-01-01",
                "end_date":   "2026-12-31",
        })
        c.Params = gin.Params{{Key: "discom_id", Value: "DISCOM001"}}

        handlers.GetGridPricingChangeLogs(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetEnergyCreditLedger_WithFilters(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "ledger-filt", Email: "ledger-filt@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/energy-credits/ledger", map[string]string{
                "entry_type": "credit",
                "reason":     "charge",
                "start_date": "2026-01-01",
                "end_date":   "2026-12-31",
        })
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

        handlers.GetEnergyCreditLedger(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetEnergyCreditTransfers_WithFilters(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "xfer-filt", Email: "xfer-filt@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/energy-credits/transfers", map[string]string{
                "direction":  "sent",
                "start_date": "2026-01-01",
                "end_date":   "2026-12-31",
        })
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

        handlers.GetEnergyCreditTransfers(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetEnergyCreditTransfers_ReceivedFilter(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "xfer-recv", Email: "xfer-recv@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/energy-credits/transfers", map[string]string{
                "direction": "received",
        })
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

        handlers.GetEnergyCreditTransfers(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetFleetComplianceLogs_WithFilters(t *testing.T) {
        helpers.SetupTestDB(t)
        fleet := models.Fleet{ID: "FLEET-CL", Name: "Compliance Fleet"}
        database.DB.Create(&fleet)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/fleets/FLEET-CL/compliance-logs", map[string]string{
                "status":     "accepted",
                "vehicle_id": "1",
        })
        c.Params = gin.Params{{Key: "id", Value: "FLEET-CL"}}

        handlers.GetFleetComplianceLogs(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestCreateBooking_MissingVehicleID(t *testing.T) {
        helpers.SetupTestDB(t)
        body := []byte(`{"user_id": 1, "connector_id": "C1", "booking_time": "2026-06-01T10:00:00Z"}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/bookings", body)

        handlers.CreateBooking(c)

        if w.Code != http.StatusBadRequest {
                t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestCreateBooking_MissingConnectorID(t *testing.T) {
        helpers.SetupTestDB(t)
        body := []byte(`{"user_id": 1, "vehicle_id": 1, "booking_time": "2026-06-01T10:00:00Z"}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/bookings", body)

        handlers.CreateBooking(c)

        if w.Code != http.StatusBadRequest {
                t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestCreateBooking_MissingBookingTime(t *testing.T) {
        helpers.SetupTestDB(t)
        body := []byte(`{"user_id": 1, "vehicle_id": 1, "connector_id": "C1"}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/bookings", body)

        handlers.CreateBooking(c)

        if w.Code != http.StatusBadRequest {
                t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetDiscomDashboard_WithDateAndSourceFilters(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/discoms/DISCOM001/dashboard", map[string]string{
                "source_id":  "ES-SOLAR",
                "start_date": "2026-01-01",
                "end_date":   "2026-12-31",
        })
        c.Params = gin.Params{{Key: "discom_id", Value: "DISCOM001"}}

        handlers.GetDiscomDashboard(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetDiscomDashboard_AllSourceID(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/discoms/DISCOM001/dashboard", map[string]string{
                "source_id": "all",
        })
        c.Params = gin.Params{{Key: "discom_id", Value: "DISCOM001"}}

        handlers.GetDiscomDashboard(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetAllDiscomPowerGeneration_WithSourceFilter(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/discoms/DISCOM001/power-generation", map[string]string{
                "source_id": "ES-SOLAR",
        })
        c.Params = gin.Params{{Key: "discom_id", Value: "DISCOM001"}}

        handlers.GetAllDiscomPowerGenerationRecords(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetAllDiscomConsumption_WithSourceFilter(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/discoms/DISCOM001/consumption", map[string]string{
                "source_id": "ES-SOLAR",
        })
        c.Params = gin.Params{{Key: "discom_id", Value: "DISCOM001"}}

        handlers.GetAllDiscomConsumptionRecords(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetFleetComplianceLogs_NoFilters(t *testing.T) {
        helpers.SetupTestDB(t)
        fleet := models.Fleet{ID: "FLEET-CL2", Name: "Compliance Fleet 2"}
        database.DB.Create(&fleet)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/fleets/FLEET-CL2/compliance-logs", map[string]string{"page": "1"})
        c.Params = gin.Params{{Key: "id", Value: "FLEET-CL2"}}

        handlers.GetFleetComplianceLogs(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetFleetComplianceLogs_WithDateFilter(t *testing.T) {
        helpers.SetupTestDB(t)
        fleet := models.Fleet{ID: "FLEET-CLD", Name: "Date Compliance Fleet"}
        database.DB.Create(&fleet)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/fleets/FLEET-CLD/compliance-logs", map[string]string{
                "start_date": "2026-01-01",
                "end_date":   "2026-12-31",
        })
        c.Params = gin.Params{{Key: "id", Value: "FLEET-CLD"}}

        handlers.GetFleetComplianceLogs(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetGridLocations_WithTypeFilter(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/discoms/DISCOM001/grid-locations", map[string]string{"type": "substation"})
        c.Params = gin.Params{{Key: "discom_id", Value: "DISCOM001"}}

        handlers.GetGridLocations(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetBookings_WithStationFilter(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/bookings", map[string]string{
                "station_id": "99",
        })

        handlers.GetBookings(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetBookings_WithDateFilter(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/bookings", map[string]string{
                "start_date": "2026-01-01",
                "end_date":   "2026-12-31",
        })

        handlers.GetBookings(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetEnergyCreditLedger_WithReasonFilter(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "ledger-reason", Email: "ledger-reason@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/energy-credits/ledger", map[string]string{
                "reason": "sell",
        })
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

        handlers.GetEnergyCreditLedger(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetEnergyCreditLedger_WithDateRange(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "ledger-date", Email: "ledger-date@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/energy-credits/ledger", map[string]string{
                "start_date": "2026-01-01",
                "end_date":   "2026-12-31",
        })
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

        handlers.GetEnergyCreditLedger(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetAllUserSessions_WithDateFilter(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "sess-date", Email: "sess-date@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/sessions", map[string]string{
                "start_date": "2026-01-01",
                "end_date":   "2026-12-31",
        })
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

        handlers.GetAllUserSessions(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetAlerts_WithIsReadFilter(t *testing.T) {
        helpers.SetupTestDB(t)
        fleet := models.Fleet{ID: "FLEET-RD", Name: "Read Alert Fleet"}
        database.DB.Create(&fleet)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/fleets/FLEET-RD/alerts", map[string]string{"is_read": "true"})
        c.Params = gin.Params{{Key: "id", Value: "FLEET-RD"}}

        handlers.GetAlerts(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetAlerts_WithSeverityFilter(t *testing.T) {
        helpers.SetupTestDB(t)
        fleet := models.Fleet{ID: "FLEET-SEV", Name: "Severity Fleet"}
        database.DB.Create(&fleet)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/fleets/FLEET-SEV/alerts", map[string]string{"severity": "critical"})
        c.Params = gin.Params{{Key: "id", Value: "FLEET-SEV"}}

        handlers.GetAlerts(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetChargingStations_WithLocationAndRadius(t *testing.T) {
        helpers.SetupTestDB(t)
        database.DB.Create(&models.CPOLocation{Name: "Near Station", City: "Test", Country: "IN", Latitude: 12.97, Longitude: 77.59, OperatorID: "OP-LOC1"})
        database.DB.Create(&models.CPOLocation{Name: "Far Station", City: "Test", Country: "IN", Latitude: 28.61, Longitude: 77.23, OperatorID: "OP-LOC2"})

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/charging-stations", map[string]string{
                "lat":       "12.97",
                "lng":       "77.59",
                "radius_km": "5",
        })

        handlers.GetChargingStations(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetChargingStations_WithDefaultRadius(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/charging-stations", map[string]string{
                "lat": "12.97",
                "lng": "77.59",
        })

        handlers.GetChargingStations(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetVehicleRecommendations_Empty(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/vehicles/1/recommendations", map[string]string{})
        c.Params = gin.Params{{Key: "id", Value: "1"}}

        handlers.GetVehicleRecommendations(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetVehicleRecommendations_FilterByStatus(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/vehicles/1/recommendations", map[string]string{"status": "pending"})
        c.Params = gin.Params{{Key: "id", Value: "1"}}

        handlers.GetVehicleRecommendations(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetGridTariffs_WithFilters(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/discoms/DISCOM001/grid-tariffs", map[string]string{
                "location_id": "1",
                "type":        "peak",
        })
        c.Params = gin.Params{{Key: "discom_id", Value: "DISCOM001"}}

        handlers.GetGridTariffs(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestStartSessionByID_WithBookingSync(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "sess-book", Email: "sess-book@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)
        booking := models.Booking{ID: "BK-SESS-001", UserID: user.ID, Status: "pending"}
        database.DB.Create(&booking)
        vehicle := models.Vehicle{FleetID: "FLEET001", LicensePlate: "START-BK", Make: "Test", Model: "EV"}
        database.DB.Create(&vehicle)
        session := models.Session{ID: "SES-BK-001", VehicleID: vehicle.ID, Status: "pending", FleetID: "FLEET001", BookingID: "BK-SESS-001", UserID: user.ID}
        database.DB.Create(&session)

        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/sessions/SES-BK-001/start", nil)
        c.Params = gin.Params{{Key: "id", Value: "SES-BK-001"}}

        handlers.StartSessionByID(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetAllUserSessions_WithSessions(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "sess-data", Email: "sess-data@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)
        vehicle := models.Vehicle{FleetID: "FLEET001", LicensePlate: "SESS-001", Make: "Test", Model: "EV"}
        database.DB.Create(&vehicle)
        database.DB.Create(&models.Session{ID: "SES-USR-001", VehicleID: vehicle.ID, Status: "active", FleetID: "FLEET001", UserID: user.ID})
        database.DB.Create(&models.Session{ID: "SES-USR-002", VehicleID: vehicle.ID, Status: "completed", FleetID: "FLEET001", UserID: user.ID})

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/sessions", map[string]string{})
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

        handlers.GetAllUserSessions(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetUserComplianceLogs_WithData(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "comp-data", Email: "comp-data@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/compliance-logs", map[string]string{})
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

        handlers.GetUserComplianceLogs(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetSustainabilityLeaderboard_CustomLimit(t *testing.T) {
        helpers.SetupTestDB(t)
        user1 := models.User{Name: "leader1", Email: "leader1@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user1)
        user2 := models.User{Name: "leader2", Email: "leader2@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user2)
        database.DB.Create(&models.SustainabilityScore{UserID: user1.ID, GreenScore: 80})
        database.DB.Create(&models.SustainabilityScore{UserID: user2.ID, GreenScore: 60})

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users/sustainability-leaderboard", map[string]string{"limit": "5"})

        handlers.GetSustainabilityLeaderboard(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestCreateBooking_SuccessPath(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "booking-creator", Email: "booking-creator@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)
        vehicle := models.Vehicle{FleetID: "FLEET001", LicensePlate: "BK-CRT", Make: "Test", Model: "EV"}
        database.DB.Create(&vehicle)

        body := []byte(`{"user_id": ` + strconv.FormatInt(user.ID, 10) + `, "vehicle_id": ` + strconv.FormatInt(int64(vehicle.ID), 10) + `, "connector_id": "C-FAKE", "booking_time": "2026-06-01T10:00:00Z"}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/bookings", body)

        handlers.CreateBooking(c)

        if w.Code != http.StatusCreated {
                t.Fatalf("expected 201, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestMarkAllAlertsRead_WithFleet(t *testing.T) {
        helpers.SetupTestDB(t)
        fleet := models.Fleet{ID: "FLEET-MAR", Name: "Mark Fleet"}
        database.DB.Create(&fleet)

        c, w := helpers.NewGinTestContext(http.MethodPatch, "/api/v1/fleets/FLEET-MAR/alerts/read-all", nil)
        c.Params = gin.Params{{Key: "id", Value: "FLEET-MAR"}}

        handlers.MarkAllAlertsRead(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}
