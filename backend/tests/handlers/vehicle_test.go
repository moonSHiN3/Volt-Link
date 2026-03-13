package handlers_test

import (
	"encoding/json"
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

func TestGetVehicles_WithPagination(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "driver-veh", Email: "driver-veh@test.com", Role: "driver"}
	database.DB.Create(&user)

	vehicle := models.Vehicle{
		FleetID:      "f-veh",
		LicensePlate: "KA-01-VH-1234",
		Make:         "Tesla",
		Model:        "Model 3",
		CurrentSoc:   75,
		DriverID:     &user.ID,
	}
	database.DB.Create(&vehicle)

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/vehicles", map[string]string{"page": "1", "page_size": "20"})

	handlers.GetVehicles(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var resp handlers.PaginatedResponse
	json.Unmarshal(w.Body.Bytes(), &resp)
	if resp.Pagination.Total != 1 {
		t.Fatalf("expected total 1, got %d", resp.Pagination.Total)
	}
}

func TestGetVehicles_WithStatusFilter(t *testing.T) {
	helpers.SetupTestDB(t)

	database.DB.Create(&models.Vehicle{FleetID: "f-veh-filter", LicensePlate: "LP-ACTIVE", Status: "active"})
	database.DB.Create(&models.Vehicle{FleetID: "f-veh-filter", LicensePlate: "LP-INACTIVE", Status: "inactive"})

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/vehicles", map[string]string{"status": "active", "page": "1"})

	handlers.GetVehicles(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var resp handlers.PaginatedResponse
	json.Unmarshal(w.Body.Bytes(), &resp)
	if resp.Pagination.Total != 1 {
		t.Fatalf("expected total 1 active vehicle, got %d", resp.Pagination.Total)
	}
}

func TestGetVehicle_ById(t *testing.T) {
	helpers.SetupTestDB(t)

	vehicle := models.Vehicle{
		FleetID:      "f-get-veh",
		LicensePlate: "KA-GET-VEH",
		Make:         "Tesla",
		Model:        "Model Y",
		CurrentSoc:   80,
	}
	database.DB.Create(&vehicle)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/vehicles/"+strconv.FormatUint(uint64(vehicle.ID), 10), nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatUint(uint64(vehicle.ID), 10)}}

	handlers.GetVehicle(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var resp models.Vehicle
	json.Unmarshal(w.Body.Bytes(), &resp)
	if resp.LicensePlate != "KA-GET-VEH" {
		t.Fatalf("expected license plate 'KA-GET-VEH', got '%s'", resp.LicensePlate)
	}
}

func TestGetVehicle_Missing(t *testing.T) {
	helpers.SetupTestDB(t)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/vehicles/99999", nil)
	c.Params = gin.Params{{Key: "id", Value: "99999"}}

	handlers.GetVehicle(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCreateVehicle_NewVehicle(t *testing.T) {
	helpers.SetupTestDB(t)

	body := []byte(`{"fleet_id": "f-new-veh", "license_plate": "KA-NEW-VEH", "make": "BYD", "model": "Seal", "current_soc": 90}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/vehicles", body)

	handlers.CreateVehicle(c)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d body=%s", w.Code, w.Body.String())
	}

	var resp models.Vehicle
	json.Unmarshal(w.Body.Bytes(), &resp)
	if resp.LicensePlate != "KA-NEW-VEH" {
		t.Fatalf("expected license plate 'KA-NEW-VEH', got '%s'", resp.LicensePlate)
	}
}

func TestCreateVehicle_BadRequest(t *testing.T) {
	helpers.SetupTestDB(t)

	body := []byte(`{invalid json`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/vehicles", body)

	handlers.CreateVehicle(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCreateVehicle_DriverAlreadyAssigned(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "busy-driver", Email: "busy@test.com", Role: "driver"}
	database.DB.Create(&user)

	// First vehicle for this driver
	v1 := models.Vehicle{FleetID: "f1", LicensePlate: "LP-1", DriverID: &user.ID}
	database.DB.Create(&v1)

	// Try to create second vehicle for same driver
	body := []byte(`{"fleet_id": "f2", "license_plate": "LP-2", "driver_id": ` + strconv.FormatInt(user.ID, 10) + `}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/vehicles", body)

	handlers.CreateVehicle(c)

	if w.Code != http.StatusConflict {
		t.Fatalf("expected 409, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateVehicle_WithData(t *testing.T) {
	helpers.SetupTestDB(t)

	vehicle := models.Vehicle{
		FleetID:      "f-upd-veh",
		LicensePlate: "KA-UPD-VEH",
		Make:         "Tesla",
		Model:        "Model 3",
		CurrentSoc:   50,
	}
	database.DB.Create(&vehicle)

	body := []byte(`{"current_soc": 85, "status": "charging"}`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/vehicles/"+strconv.FormatUint(uint64(vehicle.ID), 10), body)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatUint(uint64(vehicle.ID), 10)}}

	handlers.UpdateVehicle(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateVehicle_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)

	body := []byte(`{"current_soc": 85}`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/vehicles/99999", body)
	c.Params = gin.Params{{Key: "id", Value: "99999"}}

	handlers.UpdateVehicle(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateVehicle_BadRequest(t *testing.T) {
	helpers.SetupTestDB(t)

	vehicle := models.Vehicle{
		FleetID:      "f-upd-bad",
		LicensePlate: "KA-UPD-BAD",
		CurrentSoc:   50,
	}
	database.DB.Create(&vehicle)

	body := []byte(`{invalid json`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/vehicles/"+strconv.FormatUint(uint64(vehicle.ID), 10), body)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatUint(uint64(vehicle.ID), 10)}}

	handlers.UpdateVehicle(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestDeleteVehicle_ById(t *testing.T) {
	helpers.SetupTestDB(t)

	vehicle := models.Vehicle{
		FleetID:      "f-del-veh",
		LicensePlate: "KA-DEL-VEH",
		CurrentSoc:   50,
	}
	database.DB.Create(&vehicle)

	c, w := helpers.NewGinTestContext(http.MethodDelete, "/api/v1/vehicles/"+strconv.FormatUint(uint64(vehicle.ID), 10), nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatUint(uint64(vehicle.ID), 10)}}

	handlers.DeleteVehicle(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetExtendedVehicle_WithData(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "driver-ext", Email: "driver-ext@test.com", Role: "driver"}
	database.DB.Create(&user)

	now := time.Now()
	vehicle := models.Vehicle{
		FleetID:            "f-ext-veh",
		LicensePlate:       "KA-EXT-VEH",
		Make:               "Tesla",
		Model:              "Model 3",
		Type:               "sedan",
		CurrentSoc:         75,
		BatteryCapacityKwh: 60,
		EfficiencyKmPerKwh: 6.0,
		Status:             "available",
		Latitude:           12.97,
		Longitude:          77.59,
		Zone:               "South Bangalore",
		DriverID:           &user.ID,
		LastLocationUpdate: &now,
	}
	database.DB.Create(&vehicle)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/vehicles/"+strconv.FormatUint(uint64(vehicle.ID), 10)+"/extended", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatUint(uint64(vehicle.ID), 10)}}

	handlers.GetExtendedVehicle(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var resp struct {
		Data models.ExtendedVehicle `json:"data"`
	}
	json.Unmarshal(w.Body.Bytes(), &resp)
	if resp.Data.LicensePlate != "KA-EXT-VEH" {
		t.Fatalf("expected license plate 'KA-EXT-VEH', got '%s'", resp.Data.LicensePlate)
	}
	if resp.Data.Battery.Percentage != 75 {
		t.Fatalf("expected battery percentage 75, got %d", resp.Data.Battery.Percentage)
	}
}

func TestGetExtendedVehicle_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/vehicles/99999/extended", nil)
	c.Params = gin.Params{{Key: "id", Value: "99999"}}

	handlers.GetExtendedVehicle(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetExtendedVehicle_LowBattery(t *testing.T) {
	helpers.SetupTestDB(t)

	vehicle := models.Vehicle{
		FleetID:            "f-ext-low",
		LicensePlate:       "KA-EXT-LOW",
		CurrentSoc:         15,
		BatteryCapacityKwh: 60,
		EfficiencyKmPerKwh: 6.0,
	}
	database.DB.Create(&vehicle)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/vehicles/"+strconv.FormatUint(uint64(vehicle.ID), 10)+"/extended", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatUint(uint64(vehicle.ID), 10)}}

	handlers.GetExtendedVehicle(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var resp struct {
		Data models.ExtendedVehicle `json:"data"`
	}
	json.Unmarshal(w.Body.Bytes(), &resp)
	if resp.Data.Battery.Status != "critical" {
		t.Fatalf("expected battery status 'critical' for soc=15, got '%s'", resp.Data.Battery.Status)
	}
}

func TestGetVehicleActiveSession_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "veh-session-user", Email: "veh-session@test.com", Role: "driver"}
	database.DB.Create(&user)

	vehicle := models.Vehicle{
		FleetID:      "f-veh-sess",
		LicensePlate: "KA-VEH-SESS",
		CurrentSoc:   50,
	}
	database.DB.Create(&vehicle)

	session := models.Session{
		ID:          "SES-VEH-ACTIVE",
		ConnectorID: "conn-veh-sess",
		UserID:      user.ID,
		VehicleID:   vehicle.ID,
		StartTime:   time.Now().Add(-10 * time.Minute),
		Status:      "active",
		StationName: "Test Station",
	}
	database.DB.Create(&session)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/vehicles/"+strconv.FormatUint(uint64(vehicle.ID), 10)+"/session", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatUint(uint64(vehicle.ID), 10)}}

	handlers.GetVehicleActiveSession(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var resp handlers.SessionDetailResponse
	json.Unmarshal(w.Body.Bytes(), &resp)
	if resp.ID != "SES-VEH-ACTIVE" {
		t.Fatalf("expected session id 'SES-VEH-ACTIVE', got '%s'", resp.ID)
	}
	if resp.LicensePlate != "KA-VEH-SESS" {
		t.Fatalf("expected license plate 'KA-VEH-SESS', got '%s'", resp.LicensePlate)
	}
}

func TestGetVehicleActiveSession_NoActiveSession(t *testing.T) {
	helpers.SetupTestDB(t)

	vehicle := models.Vehicle{
		FleetID:      "f-no-sess",
		LicensePlate: "KA-NO-SESS",
		CurrentSoc:   50,
	}
	database.DB.Create(&vehicle)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/vehicles/"+strconv.FormatUint(uint64(vehicle.ID), 10)+"/session", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatUint(uint64(vehicle.ID), 10)}}

	handlers.GetVehicleActiveSession(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetVehicleActiveSession_VehicleNotFound(t *testing.T) {
	helpers.SetupTestDB(t)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/vehicles/99999/session", nil)
	c.Params = gin.Params{{Key: "id", Value: "99999"}}

	handlers.GetVehicleActiveSession(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetVehicleActiveSession_ByLicensePlate(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "veh-lp-user", Email: "veh-lp@test.com", Role: "driver"}
	database.DB.Create(&user)

	vehicle := models.Vehicle{
		FleetID:      "f-veh-lp",
		LicensePlate: "KA-LP-SESS",
		CurrentSoc:   50,
	}
	database.DB.Create(&vehicle)

	session := models.Session{
		ID:          "SES-LP-ACTIVE",
		ConnectorID: "conn-lp-sess",
		UserID:      user.ID,
		VehicleID:   vehicle.ID,
		StartTime:   time.Now().Add(-5 * time.Minute),
		Status:      "active",
		StationName: "LP Station",
	}
	database.DB.Create(&session)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/vehicles/KA-LP-SESS/session", nil)
	c.Params = gin.Params{{Key: "id", Value: "KA-LP-SESS"}}

	handlers.GetVehicleActiveSession(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var resp handlers.SessionDetailResponse
	json.Unmarshal(w.Body.Bytes(), &resp)
	if resp.ID != "SES-LP-ACTIVE" {
		t.Fatalf("expected session id 'SES-LP-ACTIVE', got '%s'", resp.ID)
	}
}

func TestGetVehicleActiveSession_ByLicensePlateNotFound(t *testing.T) {
	helpers.SetupTestDB(t)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/vehicles/NONEXISTENT-LP/session", nil)
	c.Params = gin.Params{{Key: "id", Value: "NONEXISTENT-LP"}}

	handlers.GetVehicleActiveSession(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetExtendedVehicle_RecentUpdate(t *testing.T) {
	helpers.SetupTestDB(t)

	now := time.Now()
	minutesAgo := now.Add(-30 * time.Minute)
	vehicle := models.Vehicle{
		FleetID:            "f-recent",
		LicensePlate:       "KA-RECENT",
		CurrentSoc:         60,
		BatteryCapacityKwh: 60,
		EfficiencyKmPerKwh: 6.0,
		LastLocationUpdate: &minutesAgo,
	}
	database.DB.Create(&vehicle)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/vehicles/"+strconv.FormatUint(uint64(vehicle.ID), 10)+"/extended", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatUint(uint64(vehicle.ID), 10)}}

	handlers.GetExtendedVehicle(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetExtendedVehicle_HoursAgo(t *testing.T) {
	helpers.SetupTestDB(t)

	hoursAgo := time.Now().Add(-5 * time.Hour)
	vehicle := models.Vehicle{
		FleetID:            "f-hours",
		LicensePlate:       "KA-HOURS",
		CurrentSoc:         45,
		BatteryCapacityKwh: 60,
		EfficiencyKmPerKwh: 6.0,
		LastLocationUpdate: &hoursAgo,
	}
	database.DB.Create(&vehicle)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/vehicles/"+strconv.FormatUint(uint64(vehicle.ID), 10)+"/extended", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatUint(uint64(vehicle.ID), 10)}}

	handlers.GetExtendedVehicle(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetExtendedVehicle_DaysAgo(t *testing.T) {
	helpers.SetupTestDB(t)

	daysAgo := time.Now().Add(-48 * time.Hour)
	vehicle := models.Vehicle{
		FleetID:            "f-days",
		LicensePlate:       "KA-DAYS",
		CurrentSoc:         30,
		BatteryCapacityKwh: 60,
		EfficiencyKmPerKwh: 6.0,
		LastLocationUpdate: &daysAgo,
	}
	database.DB.Create(&vehicle)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/vehicles/"+strconv.FormatUint(uint64(vehicle.ID), 10)+"/extended", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatUint(uint64(vehicle.ID), 10)}}

	handlers.GetExtendedVehicle(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetExtendedVehicle_InvalidID(t *testing.T) {
	helpers.SetupTestDB(t)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/vehicles/invalid/extended", nil)
	c.Params = gin.Params{{Key: "id", Value: "invalid"}}

	handlers.GetExtendedVehicle(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}
