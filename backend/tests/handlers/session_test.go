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

func TestGetSession_ReturnsDetailWithElapsedAndIsLive(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-sess", Email: "u-sess@test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-sess", FleetManagerID: user.ID, Name: "f1"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-sess", LicensePlate: "LP1", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.EVSE{ID: "ev-sess", LocationID: "loc-sess"})
	database.DB.Create(&models.Connector{ID: "con-sess", EVSEID: "ev-sess", ConnectorType: "CCS"})

	startTime := time.Now().Add(-10 * time.Minute)
	session := models.Session{
		ID: "SES-TEST-1", BookingID: "", ConnectorID: "con-sess", UserID: user.ID, FleetID: "f-sess",
		VehicleID: vehicle.ID, StartTime: startTime, EndTime: nil,
		Kwh: 5.0, TotalCost: 60, StationName: "Test Hub", StartSoc: 20, CurrentSoc: 45,
		ChargingRateKw: 50, EstimatedCompletion: "15 min", SessionType: "CHARGING", Status: "active",
	}
	database.DB.Create(&session)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/sessions/SES-TEST-1", nil)
	c.Params = gin.Params{{Key: "id", Value: "SES-TEST-1"}}

	handlers.GetSession(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var resp handlers.SessionDetailResponse
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if resp.ID != "SES-TEST-1" {
		t.Errorf("expected id SES-TEST-1, got %s", resp.ID)
	}
	if !resp.IsLive {
		t.Error("expected is_live true for active session")
	}
	if resp.ElapsedSeconds < 0 {
		t.Errorf("expected elapsed_seconds >= 0, got %d", resp.ElapsedSeconds)
	}
}

func TestGetSessions_BookedOnly_Filters(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-filter", Email: "u-filter@test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-filter", FleetManagerID: user.ID, Name: "f1"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-filter", LicensePlate: "LP4", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.EVSE{ID: "ev-f", LocationID: "loc-f"})
	database.DB.Create(&models.Connector{ID: "con-f", EVSEID: "ev-f", ConnectorType: "CCS"})

	booking := models.Booking{
		ID: "BK-FILTER", UserID: user.ID, VehicleID: vehicle.ID, ConnectorID: "con-f",
		BookingTime: time.Now(), Status: "active",
	}
	database.DB.Create(&booking)

	// Session with booking (booked)
	database.DB.Create(&models.Session{
		ID: "SES-BOOKED", BookingID: "BK-FILTER", ConnectorID: "con-f", UserID: user.ID, FleetID: "f-filter",
		VehicleID: vehicle.ID, StartTime: time.Now(), Status: "active", StationName: "F",
	})
	// Session without booking (walk-in)
	database.DB.Create(&models.Session{
		ID: "SES-WALKIN", BookingID: "", ConnectorID: "con-f", UserID: user.ID, FleetID: "f-filter",
		VehicleID: vehicle.ID, StartTime: time.Now(), Status: "completed", StationName: "F",
	})

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/sessions", map[string]string{"booked_only": "true", "page": "1", "page_size": "20"})

	handlers.GetSessions(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var resp struct {
		Data       []handlers.SessionDetailResponse `json:"data"`
		Pagination struct {
			Total int64 `json:"total"`
		} `json:"pagination"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if resp.Pagination.Total != 1 {
		t.Errorf("expected total 1 session when booked_only=true, got %d", resp.Pagination.Total)
	}
	if len(resp.Data) != 1 {
		t.Errorf("expected 1 session in data when booked_only=true, got %d", len(resp.Data))
	}
	if len(resp.Data) > 0 && resp.Data[0].ID == "" {
		t.Errorf("expected non-empty session id in response")
	}
}

func TestCreateSession_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-cs", Email: "u-cs@test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-cs", FleetManagerID: user.ID, Name: "f1"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-cs", LicensePlate: "LP-CS", CurrentSoc: 30}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.EVSE{ID: "ev-cs", LocationID: "1"})
	database.DB.Create(&models.Connector{ID: "con-cs", EVSEID: "ev-cs", ConnectorType: "CCS", PowerKw: 50})
	body := []byte(`{"connector_id": "con-cs", "vehicle_id": ` + strconv.FormatUint(uint64(vehicle.ID), 10) + `, "user_id": ` + strconv.FormatInt(user.ID, 10) + `}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/sessions", body)

	handlers.CreateSession(c)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestStopSession_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-stop", Email: "u-stop@test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-stop", FleetManagerID: user.ID, Name: "f1"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-stop", LicensePlate: "LP-STOP", CurrentSoc: 50, BatteryCapacityKwh: 60}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.EVSE{ID: "ev-stop", LocationID: "1"})
	database.DB.Create(&models.Connector{ID: "con-stop", EVSEID: "ev-stop", ConnectorType: "CCS", PowerKw: 50})
	session := models.Session{
		ID: "SES-STOP-1", ConnectorID: "con-stop", UserID: user.ID, FleetID: "f-stop", VehicleID: vehicle.ID,
		StartTime: time.Now().Add(-30 * time.Minute), Status: "active", StartSoc: 20, ChargingRateKw: 50,
	}
	database.DB.Create(&session)

	c, w := helpers.NewGinTestContext(http.MethodPatch, "/api/v1/sessions/SES-STOP-1/stop", nil)
	c.Params = gin.Params{{Key: "id", Value: "SES-STOP-1"}}

	handlers.StopSession(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestStopSession_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContext(http.MethodPatch, "/api/v1/sessions/nonexistent/stop", nil)
	c.Params = gin.Params{{Key: "id", Value: "nonexistent"}}

	handlers.StopSession(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateSession_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-upd", Email: "u-upd@test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-upd", FleetManagerID: user.ID, Name: "f1"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-upd", LicensePlate: "LP-UPD", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.Connector{ID: "con-upd", EVSEID: "ev-upd", ConnectorType: "CCS"})
	session := models.Session{ID: "SES-UPD-1", ConnectorID: "con-upd", UserID: user.ID, FleetID: "f-upd", VehicleID: vehicle.ID, StartTime: time.Now(), Status: "active"}
	database.DB.Create(&session)

	body := []byte(`{"status": "completed"}`)
	c, w := helpers.NewGinTestContext(http.MethodPatch, "/api/v1/sessions/SES-UPD-1/start", body)
	c.Params = gin.Params{{Key: "id", Value: "SES-UPD-1"}}

	handlers.UpdateSession(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateSession_NoFieldsToUpdate(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-upd-none", Email: "u-upd-none@test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-upd-none", FleetManagerID: user.ID, Name: "f1"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-upd-none", LicensePlate: "LP-UPD-NONE", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.Connector{ID: "con-upd-none", EVSEID: "ev-upd-none", ConnectorType: "CCS"})
	session := models.Session{
		ID: "SES-UPD-NONE", ConnectorID: "con-upd-none", UserID: user.ID, FleetID: "f-upd-none",
		VehicleID: vehicle.ID, StartTime: time.Now(), Status: "active",
	}
	database.DB.Create(&session)

	// Empty JSON object → no fields set on UpdateSessionRequest
	body := []byte(`{}`)
	c, w := helpers.NewGinTestContext(http.MethodPatch, "/api/v1/sessions/SES-UPD-NONE/start", body)
	c.Params = gin.Params{{Key: "id", Value: "SES-UPD-NONE"}}

	handlers.UpdateSession(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 when no fields to update, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetSessionByBookingID_NotFoundBooking(t *testing.T) {
	helpers.SetupTestDB(t)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/bookings/BK-MISSING/session", nil)
	c.Params = gin.Params{{Key: "id", Value: "BK-MISSING"}}

	handlers.GetSessionByBookingID(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404 when booking not found, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetSessionByBookingID_NotFoundSession(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-bk", Email: "u-bk@test", Role: "driver"}
	database.DB.Create(&user)
	vehicle := models.Vehicle{FleetID: "f-bk", LicensePlate: "LP-BK", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.Connector{ID: "con-bk", EVSEID: "ev-bk", ConnectorType: "CCS"})
	booking := models.Booking{
		ID: "BK-NO-SESSION", UserID: user.ID, VehicleID: vehicle.ID, ConnectorID: "con-bk",
		BookingTime: time.Now(), Status: "active",
	}
	database.DB.Create(&booking)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/bookings/BK-NO-SESSION/session", nil)
	c.Params = gin.Params{{Key: "id", Value: "BK-NO-SESSION"}}

	handlers.GetSessionByBookingID(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404 when no session for booking, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestStopSession_NotActive(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-stop-inactive", Email: "u-stop-inactive@test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-stop-inactive", FleetManagerID: user.ID, Name: "f1"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-stop-inactive", LicensePlate: "LP-STOP-INACTIVE", CurrentSoc: 50, BatteryCapacityKwh: 60}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.EVSE{ID: "ev-stop-inactive", LocationID: "1"})
	database.DB.Create(&models.Connector{ID: "con-stop-inactive", EVSEID: "ev-stop-inactive", ConnectorType: "CCS", PowerKw: 50})
	session := models.Session{
		ID: "SES-STOP-INACTIVE", ConnectorID: "con-stop-inactive", UserID: user.ID, FleetID: "f-stop-inactive", VehicleID: vehicle.ID,
		StartTime: time.Now().Add(-30 * time.Minute), Status: "completed", StartSoc: 20, ChargingRateKw: 50,
	}
	database.DB.Create(&session)

	c, w := helpers.NewGinTestContext(http.MethodPatch, "/api/v1/sessions/SES-STOP-INACTIVE/stop", nil)
	c.Params = gin.Params{{Key: "id", Value: "SES-STOP-INACTIVE"}}

	handlers.StopSession(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for non-active session, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestStopSession_WithEnergySourceAndCredits(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-stop-credits", Email: "u-stop-credits@test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-stop-credits", FleetManagerID: user.ID, Name: "f1"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-stop-credits", LicensePlate: "LP-STOP-CREDITS", CurrentSoc: 30, BatteryCapacityKwh: 60}
	database.DB.Create(&vehicle)

	energySource := models.EnergySource{ID: "ES-STOP", Name: "Solar", Category: "renewable", CarbonIntensity: 0.05}
	database.DB.Create(&energySource)

	evse := models.EVSE{ID: "ev-stop-credits", LocationID: "1", EnergySourceID: energySource.ID}
	database.DB.Create(&evse)

	tariff := models.CPOTariff{ID: "tariff-stop", BasePricePerKwh: 10.0}
	database.DB.Create(&tariff)

	conn := models.Connector{ID: "con-stop-credits", EVSEID: "ev-stop-credits", ConnectorType: "CCS", PowerKw: 50, TariffID: tariff.ID}
	database.DB.Create(&conn)

	session := models.Session{
		ID: "SES-STOP-CREDITS", ConnectorID: "con-stop-credits", UserID: user.ID, FleetID: "f-stop-credits", VehicleID: vehicle.ID,
		StartTime: time.Now().Add(-30 * time.Minute), Status: "active", StartSoc: 30, ChargingRateKw: 50,
	}
	database.DB.Create(&session)

	c, w := helpers.NewGinTestContext(http.MethodPatch, "/api/v1/sessions/SES-STOP-CREDITS/stop", nil)
	c.Params = gin.Params{{Key: "id", Value: "SES-STOP-CREDITS"}}

	handlers.StopSession(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var resp handlers.SessionDetailResponse
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("failed to unmarshal response: %v", err)
	}
	if resp.Status != "completed" {
		t.Errorf("expected status 'completed', got '%s'", resp.Status)
	}
}

func TestUpdateSession_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)

	body := []byte(`{"status": "completed"}`)
	c, w := helpers.NewGinTestContext(http.MethodPatch, "/api/v1/sessions/nonexistent/start", body)
	c.Params = gin.Params{{Key: "id", Value: "nonexistent"}}

	handlers.UpdateSession(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateSession_BadRequest(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-upd-bad", Email: "u-upd-bad@test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-upd-bad", FleetManagerID: user.ID, Name: "f1"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-upd-bad", LicensePlate: "LP-UPD-BAD", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.Connector{ID: "con-upd-bad", EVSEID: "ev-upd-bad", ConnectorType: "CCS"})
	session := models.Session{
		ID: "SES-UPD-BAD", ConnectorID: "con-upd-bad", UserID: user.ID, FleetID: "f-upd-bad",
		VehicleID: vehicle.ID, StartTime: time.Now(), Status: "active",
	}
	database.DB.Create(&session)

	body := []byte(`{invalid json`)
	c, w := helpers.NewGinTestContext(http.MethodPatch, "/api/v1/sessions/SES-UPD-BAD/start", body)
	c.Params = gin.Params{{Key: "id", Value: "SES-UPD-BAD"}}

	handlers.UpdateSession(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCreateSession_VehicleNotFound(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-cs-noveh", Email: "u-cs-noveh@test", Role: "driver"}
	database.DB.Create(&user)
	database.DB.Create(&models.EVSE{ID: "ev-cs-noveh", LocationID: "1"})
	database.DB.Create(&models.Connector{ID: "con-cs-noveh", EVSEID: "ev-cs-noveh", ConnectorType: "CCS", PowerKw: 50})

	body := []byte(`{"connector_id": "con-cs-noveh", "vehicle_id": 99999, "user_id": ` + strconv.FormatInt(user.ID, 10) + `}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/sessions", body)

	handlers.CreateSession(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404 for vehicle not found, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCreateSession_ConnectorNotFound(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-cs-noconn", Email: "u-cs-noconn@test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-cs-noconn", FleetManagerID: user.ID, Name: "f1"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-cs-noconn", LicensePlate: "LP-CS-NOCONN", CurrentSoc: 30}
	database.DB.Create(&vehicle)

	body := []byte(`{"connector_id": "nonexistent-conn", "vehicle_id": ` + strconv.FormatUint(uint64(vehicle.ID), 10) + `, "user_id": ` + strconv.FormatInt(user.ID, 10) + `}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/sessions", body)

	handlers.CreateSession(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404 for connector not found, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCreateSession_BadRequest(t *testing.T) {
	helpers.SetupTestDB(t)

	body := []byte(`{invalid json`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/sessions", body)

	handlers.CreateSession(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetSession_NotFoundByID(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/sessions/nonexistent", nil)
	c.Params = gin.Params{{Key: "id", Value: "nonexistent"}}

	handlers.GetSession(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetSessions_WithStatusFilter(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-status-filter", Email: "u-status-filter@test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-status-filter", FleetManagerID: user.ID, Name: "f1"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-status-filter", LicensePlate: "LP-SF", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.Connector{ID: "con-sf", EVSEID: "ev-sf", ConnectorType: "CCS"})

	database.DB.Create(&models.Session{
		ID: "SES-ACTIVE-SF", ConnectorID: "con-sf", UserID: user.ID, FleetID: "f-status-filter",
		VehicleID: vehicle.ID, StartTime: time.Now(), Status: "active", StationName: "SF",
	})
	database.DB.Create(&models.Session{
		ID: "SES-COMPLETED-SF", ConnectorID: "con-sf", UserID: user.ID, FleetID: "f-status-filter",
		VehicleID: vehicle.ID, StartTime: time.Now(), Status: "completed", StationName: "SF",
	})

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/sessions", map[string]string{"status": "active", "page": "1", "page_size": "20"})

	handlers.GetSessions(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var resp struct {
		Data       []handlers.SessionDetailResponse `json:"data"`
		Pagination struct {
			Total int64 `json:"total"`
		} `json:"pagination"`
	}
	json.Unmarshal(w.Body.Bytes(), &resp)
	if resp.Pagination.Total != 1 {
		t.Errorf("expected total 1 active session, got %d", resp.Pagination.Total)
	}
}
