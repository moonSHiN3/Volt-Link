package routes_test

import (
	"bytes"
	"net/http"
	"net/http/httptest"
	"strconv"
	"testing"
	"time"

	"voltlink-backend/database"
	"voltlink-backend/models"
	"voltlink-backend/routes"
	"voltlink-backend/tests/helpers"
)

func TestSetupRouter_HealthEndpoint(t *testing.T) {
	helpers.SetupTestDB(t)
	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/health", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for /api/v1/health, got %d", w.Code)
	}
}

func TestSetupRouter_SwaggerDoc(t *testing.T) {
	helpers.SetupTestDB(t)
	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/swagger/index.html", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	// Swagger may redirect or return 200
	if w.Code != http.StatusOK && w.Code != http.StatusMovedPermanently && w.Code != http.StatusFound {
		t.Fatalf("expected 200/301/302 for swagger, got %d", w.Code)
	}
}

func TestRouter_CreateBooking_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	// Seed minimal graph required by POST /api/v1/bookings
	user := models.User{Name: "router-book", Email: "router-book@test.com", Role: "driver"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("create user: %v", err)
	}
	fleet := models.Fleet{ID: "rf-1", FleetManagerID: user.ID, Name: "Router Fleet"}
	if err := database.DB.Create(&fleet).Error; err != nil {
		t.Fatalf("create fleet: %v", err)
	}
	vehicle := models.Vehicle{FleetID: fleet.ID, LicensePlate: "RPLATE", CurrentSoc: 50}
	if err := database.DB.Create(&vehicle).Error; err != nil {
		t.Fatalf("create vehicle: %v", err)
	}
	evse := models.EVSE{ID: "revse", LocationID: "loc-router"}
	if err := database.DB.Create(&evse).Error; err != nil {
		t.Fatalf("create evse: %v", err)
	}
	conn := models.Connector{ID: "rconn", EVSEID: evse.ID, ConnectorType: "CCS"}
	if err := database.DB.Create(&conn).Error; err != nil {
		t.Fatalf("create connector: %v", err)
	}

	r := routes.SetupRouter()

	bt := time.Now().Add(1 * time.Hour).UTC()
	body := []byte(`{"user_id": ` + strconv.FormatInt(user.ID, 10) + `, "vehicle_id": ` + strconv.FormatUint(uint64(vehicle.ID), 10) + `, "connector_id": "rconn", "booking_time": "` + bt.Format(time.RFC3339) + `"}`)

	req := httptest.NewRequest(http.MethodPost, "/api/v1/bookings", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201 for router booking create, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_GetChargingStations_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	// Seed one station so list endpoint returns data from real router path
	user := models.User{Name: "router-cpo", Email: "router-cpo@test.com", Role: "CPO_MGR"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("create user: %v", err)
	}
	loc := models.CPOLocation{
		Name:       "Router Station",
		City:       "City",
		Country:    "IN",
		Latitude:   12.97,
		Longitude:  77.59,
		OperatorID: "ROUTER",
	}
	if err := database.DB.Create(&loc).Error; err != nil {
		t.Fatalf("create station: %v", err)
	}

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/charging-stations?page=1&page_size=10", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router charging-stations, got %d body=%s", w.Code, w.Body.String())
	}
}

