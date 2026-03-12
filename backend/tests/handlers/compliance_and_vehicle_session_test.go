package handlers_test

import (
	"net/http"
	"strconv"
	"testing"
	"time"

	"github.com/gin-gonic/gin"

	"voltlink-backend/database"
	"voltlink-backend/handlers"
	"voltlink-backend/models"
	"voltlink-backend/tests/helpers"
)

func TestGetUserComplianceLogs_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "u-comp", Email: "u-comp@test.com", Role: "driver"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}
	vehicle := models.Vehicle{FleetID: "f-comp", LicensePlate: "COMP-1", CurrentSoc: 50}
	if err := database.DB.Create(&vehicle).Error; err != nil {
		t.Fatalf("failed to create vehicle: %v", err)
	}

	log := models.DriverComplianceLog{
		UserID:           user.ID,
		VehicleID:        &vehicle.ID,
		RecommendationID: "",
		ComplianceStatus: "accepted",
		Reason:           "Followed recommendation",
	}
	if err := database.DB.Create(&log).Error; err != nil {
		t.Fatalf("failed to create compliance log: %v", err)
	}

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/compliance-logs", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.GetUserComplianceLogs(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetFleetComplianceLogs_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	manager := models.User{Name: "fm-comp", Email: "fm-comp@test.com", Role: "admin"}
	if err := database.DB.Create(&manager).Error; err != nil {
		t.Fatalf("failed to create fleet manager: %v", err)
	}
	fleet := models.Fleet{ID: "f-comp-logs", FleetManagerID: manager.ID, Name: "Compliance Fleet"}
	if err := database.DB.Create(&fleet).Error; err != nil {
		t.Fatalf("failed to create fleet: %v", err)
	}

	driver := models.User{Name: "driver-comp", Email: "driver-comp@test.com", Role: "driver"}
	if err := database.DB.Create(&driver).Error; err != nil {
		t.Fatalf("failed to create driver: %v", err)
	}
	vehicle := models.Vehicle{FleetID: fleet.ID, LicensePlate: "C-LOG", CurrentSoc: 60}
	if err := database.DB.Create(&vehicle).Error; err != nil {
		t.Fatalf("failed to create vehicle: %v", err)
	}

	rec := models.AIRecommendation{
		ID:            "rec-comp-1",
		UserID:        driver.ID,
		VehicleID:     &vehicle.ID,
		EVSEID:        "ev-comp",
		StationID:     1,
		ReasonSummary: "Charge now",
		Type:          "charging",
		Status:        "accepted",
	}
	if err := database.DB.Create(&rec).Error; err != nil {
		t.Fatalf("failed to create recommendation: %v", err)
	}

	log := models.DriverComplianceLog{
		UserID:           driver.ID,
		VehicleID:        &vehicle.ID,
		RecommendationID: rec.ID,
		ComplianceStatus: "accepted",
		Reason:           "Followed",
	}
	if err := database.DB.Create(&log).Error; err != nil {
		t.Fatalf("failed to create compliance log: %v", err)
	}

	query := map[string]string{"page": "1", "page_size": "10", "status": "accepted"}
	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/fleets/"+fleet.ID+"/compliance-logs", query)
	c.Params = gin.Params{{Key: "id", Value: fleet.ID}}

	handlers.GetFleetComplianceLogs(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetFleetAnalytics_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	manager := models.User{Name: "fm-analytics", Email: "fm-analytics@test.com", Role: "admin"}
	if err := database.DB.Create(&manager).Error; err != nil {
		t.Fatalf("failed to create fleet manager: %v", err)
	}
	fleet := models.Fleet{ID: "f-analytics", FleetManagerID: manager.ID, Name: "Analytics Fleet"}
	if err := database.DB.Create(&fleet).Error; err != nil {
		t.Fatalf("failed to create fleet: %v", err)
	}

	vehicles := []models.Vehicle{
		{FleetID: fleet.ID, LicensePlate: "VA1", Status: "active", CurrentSoc: 80},
		{FleetID: fleet.ID, LicensePlate: "VC1", Status: "charging", CurrentSoc: 40},
		{FleetID: fleet.ID, LicensePlate: "VM1", Status: "maintenance", CurrentSoc: 50},
		{FleetID: fleet.ID, LicensePlate: "VI1", Status: "idle", CurrentSoc: 30},
	}
	if err := database.DB.Create(&vehicles).Error; err != nil {
		t.Fatalf("failed to create vehicles: %v", err)
	}

	session := models.Session{
		ID:        "SES-AN-1",
		FleetID:   fleet.ID,
		Status:    "completed",
		TotalCost: 100,
		Kwh:       20,
	}
	if err := database.DB.Create(&session).Error; err != nil {
		t.Fatalf("failed to create session: %v", err)
	}

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/fleets/"+fleet.ID+"/analytics", nil)
	c.Params = gin.Params{{Key: "id", Value: fleet.ID}}

	handlers.GetFleetAnalytics(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetVehicleActiveSession_ByIDAndPlate(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "v-sess", Email: "v-sess@test.com", Role: "driver"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}
	fleet := models.Fleet{ID: "f-v-sess", FleetManagerID: user.ID, Name: "Vehicle Fleet"}
	if err := database.DB.Create(&fleet).Error; err != nil {
		t.Fatalf("failed to create fleet: %v", err)
	}
	vehicle := models.Vehicle{FleetID: fleet.ID, LicensePlate: "ACT-1", CurrentSoc: 70}
	if err := database.DB.Create(&vehicle).Error; err != nil {
		t.Fatalf("failed to create vehicle: %v", err)
	}

	// Active session for this vehicle
	session := models.Session{
		ID:          "SES-ACTV",
		VehicleID:   vehicle.ID,
		FleetID:     fleet.ID,
		UserID:      user.ID,
		Status:      "active",
		StartTime:   time.Now().Add(-10 * time.Minute),
		StationName: "Test Hub",
	}
	if err := database.DB.Create(&session).Error; err != nil {
		t.Fatalf("failed to create session: %v", err)
	}

	// Lookup by numeric vehicle ID
	cID, wID := helpers.NewGinTestContext(http.MethodGet, "/api/v1/vehicles/"+strconv.FormatUint(uint64(vehicle.ID), 10)+"/session", nil)
	cID.Params = gin.Params{{Key: "id", Value: strconv.FormatUint(uint64(vehicle.ID), 10)}}

	handlers.GetVehicleActiveSession(cID)
	if wID.Code != http.StatusOK {
		t.Fatalf("expected 200 by ID, got %d body=%s", wID.Code, wID.Body.String())
	}

	// Lookup by license plate (non-numeric path param)
	cPlate, wPlate := helpers.NewGinTestContext(http.MethodGet, "/api/v1/vehicles/"+vehicle.LicensePlate+"/session", nil)
	cPlate.Params = gin.Params{{Key: "id", Value: vehicle.LicensePlate}}

	handlers.GetVehicleActiveSession(cPlate)
	if wPlate.Code != http.StatusOK {
		t.Fatalf("expected 200 by plate, got %d body=%s", wPlate.Code, wPlate.Body.String())
	}
}
