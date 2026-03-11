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

func TestSetupRouter_CORS_OptionsRequest(t *testing.T) {
	helpers.SetupTestDB(t)
	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodOptions, "/api/v1/users", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusNoContent {
		t.Fatalf("expected 204 for OPTIONS request, got %d", w.Code)
	}

	allowOrigin := w.Header().Get("Access-Control-Allow-Origin")
	if allowOrigin != "*" {
		t.Fatalf("expected Access-Control-Allow-Origin '*', got '%s'", allowOrigin)
	}

	allowMethods := w.Header().Get("Access-Control-Allow-Methods")
	if allowMethods == "" {
		t.Fatal("expected Access-Control-Allow-Methods header to be set")
	}
}

func TestRouter_GetUsers_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	database.DB.Create(&models.User{Name: "router-user", Email: "router-user@test.com", Role: "driver"})

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/users?page=1&page_size=10", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router users, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_GetFleets_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "router-fleet-mgr", Email: "router-fleet-mgr@test.com", Role: "fleet_manager"}
	database.DB.Create(&user)

	fleet := models.Fleet{ID: "router-fleet-1", FleetManagerID: user.ID, Name: "Router Fleet"}
	database.DB.Create(&fleet)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/fleets?page=1&page_size=10", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router fleets, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_GetVehicles_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	database.DB.Create(&models.Vehicle{FleetID: "router-fleet", LicensePlate: "ROUTER-VEH", CurrentSoc: 75})

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/vehicles?page=1&page_size=10", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router vehicles, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_GetSessions_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/sessions?page=1&page_size=10", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router sessions, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_GetEnergySources_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	database.DB.Create(&models.EnergySource{ID: "ES-ROUTER", Name: "Solar", Category: "renewable"})

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/energy-sources?page=1&page_size=10", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router energy-sources, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_CPOAnalytics_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/cpo/dashboard-analytics", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router cpo dashboard analytics, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_DiscomDashboard_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/discoms/d1/dashboard", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router discom dashboard, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_B2CLiveRates_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/b2c/live-rates?lat=12.97&lng=77.59", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router b2c live-rates, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_SustainabilityLeaderboard_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/users/sustainability/leaderboard", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router sustainability leaderboard, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_GetBookings_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/bookings?page=1&page_size=10", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router bookings, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_GetVehicleRecommendations_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "rec-user", Email: "rec-user@test.com", Role: "driver"}
	database.DB.Create(&user)

	fleet := models.Fleet{ID: "f-rec", FleetManagerID: user.ID, Name: "Rec Fleet"}
	database.DB.Create(&fleet)

	vehicle := models.Vehicle{FleetID: "f-rec", LicensePlate: "REC-VEH", CurrentSoc: 50}
	database.DB.Create(&vehicle)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/vehicles/"+strconv.FormatUint(uint64(vehicle.ID), 10)+"/recommendations?page=1", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router vehicle recommendations, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_GridLocations_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/discoms/d1/grid-locations?page=1&page_size=10", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router grid locations, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_GridTariffs_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/discoms/d1/grid-tariffs?page=1", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router grid tariffs, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_StationSlots_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	loc := models.CPOLocation{Name: "Slots Station", OperatorID: "OP1"}
	database.DB.Create(&loc)

	evse := models.EVSE{ID: "evse-slots-router", LocationID: strconv.FormatInt(loc.ID, 10)}
	database.DB.Create(&evse)

	conn := models.Connector{ID: "conn-slots-router", EVSEID: "evse-slots-router", ConnectorType: "CCS", PowerKw: 50}
	database.DB.Create(&conn)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/charging-stations/"+strconv.FormatInt(loc.ID, 10)+"/slots", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router station slots, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_StationForecast_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	loc := models.CPOLocation{Name: "Forecast Station", OperatorID: "OP1"}
	database.DB.Create(&loc)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/charging-stations/"+strconv.FormatInt(loc.ID, 10)+"/forecast?page=1", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router station forecast, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_FleetAlerts_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "fleet-alert-mgr", Email: "fleet-alert@test.com", Role: "admin"}
	database.DB.Create(&user)

	fleet := models.Fleet{ID: "router-alerts-fleet", FleetManagerID: user.ID, Name: "Alerts Fleet"}
	database.DB.Create(&fleet)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/fleets/router-alerts-fleet/alerts?page=1", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router fleet alerts, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_FleetAnalytics_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "fleet-analytics-mgr", Email: "fleet-analytics@test.com", Role: "admin"}
	database.DB.Create(&user)

	fleet := models.Fleet{ID: "router-analytics-fleet", FleetManagerID: user.ID, Name: "Analytics Fleet"}
	database.DB.Create(&fleet)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/fleets/router-analytics-fleet/analytics", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router fleet analytics, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_DiscomPowerGeneration_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/discoms/d1/power-generation?page=1", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router discom power generation, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_DiscomConsumption_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/discoms/d1/consumption?page=1", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router discom consumption, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_DiscomRevenue_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/discoms/d1/revenue?page=1", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router discom revenue, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_DiscomDemandForecast_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/discoms/d1/demand-forecast?page=1", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router discom demand forecast, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_CPOPerformanceAnalytics_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/cpo/performance-analytics", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router cpo performance analytics, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_CPORevenueAnalytics_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/cpo/revenue-analytics", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router cpo revenue analytics, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_CPOPricingBase_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/cpo/pricing-base", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router cpo pricing base, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_EnergyCreditBalance_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "credit-user", Email: "credit-user@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/energy-credits/balance", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router energy credit balance, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_EnergyCreditLedger_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "ledger-user", Email: "ledger-user@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/energy-credits/ledger?page=1", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router energy credit ledger, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_EnergyCreditTransfers_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "transfers-user", Email: "transfers-user@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/energy-credits/transfers?page=1", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router energy credit transfers, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_StationRatings_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	loc := models.CPOLocation{Name: "Ratings Station", OperatorID: "OP1"}
	database.DB.Create(&loc)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/charging-stations/"+strconv.FormatInt(loc.ID, 10)+"/ratings?page=1", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router station ratings, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_StationIssues_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	loc := models.CPOLocation{Name: "Issues Station", OperatorID: "OP1"}
	database.DB.Create(&loc)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/charging-stations/"+strconv.FormatInt(loc.ID, 10)+"/issues?page=1", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router station issues, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_GetUserById_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "router-get-user", Email: "router-get@test.com", Role: "driver"}
	database.DB.Create(&user)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10), nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router get user by id, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_CreateUser_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	r := routes.SetupRouter()

	body := []byte(`{"name": "new-router-user", "email": "new-router@test.com", "role": "driver"}`)
	req := httptest.NewRequest(http.MethodPost, "/api/v1/users", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201 for router create user, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_UpdateUser_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "router-upd-user", Email: "router-upd@test.com", Role: "driver"}
	database.DB.Create(&user)

	r := routes.SetupRouter()

	body := []byte(`{"name": "router-upd-updated", "email": "router-upd@test.com", "role": "driver"}`)
	req := httptest.NewRequest(http.MethodPut, "/api/v1/users/"+strconv.FormatInt(user.ID, 10), bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router update user, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_DeleteUser_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "router-del-user", Email: "router-del@test.com", Role: "driver"}
	database.DB.Create(&user)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodDelete, "/api/v1/users/"+strconv.FormatInt(user.ID, 10), nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router delete user, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_GetFleetById_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "router-fleet-get-mgr", Email: "router-fleet-get@test.com", Role: "fleet_manager"}
	database.DB.Create(&user)

	fleet := models.Fleet{ID: "router-fleet-get", FleetManagerID: user.ID, Name: "Get Fleet"}
	database.DB.Create(&fleet)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/fleets/router-fleet-get", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router get fleet by id, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_GetVehicleById_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	vehicle := models.Vehicle{FleetID: "router-veh-fleet", LicensePlate: "ROUTER-VEH-GET", CurrentSoc: 75}
	database.DB.Create(&vehicle)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/vehicles/"+strconv.FormatUint(uint64(vehicle.ID), 10), nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router get vehicle by id, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_GetExtendedVehicle_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	vehicle := models.Vehicle{FleetID: "router-ext-fleet", LicensePlate: "ROUTER-EXT", CurrentSoc: 60}
	database.DB.Create(&vehicle)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/vehicles/"+strconv.FormatUint(uint64(vehicle.ID), 10)+"/extended", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router get extended vehicle, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_GetVehicleSession_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	vehicle := models.Vehicle{FleetID: "router-ses-fleet", LicensePlate: "ROUTER-SES", CurrentSoc: 50}
	database.DB.Create(&vehicle)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/vehicles/"+strconv.FormatUint(uint64(vehicle.ID), 10)+"/session", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK && w.Code != http.StatusNotFound {
		t.Fatalf("expected 200 or 404 for router vehicle session, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_GetSessionById_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "router-session-user", Email: "router-session@test.com", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "router-ses-f", FleetManagerID: user.ID, Name: "Session Fleet"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "router-ses-f", LicensePlate: "ROUTER-SESSION", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	conn := models.Connector{ID: "router-conn-ses", EVSEID: "router-evse-ses", ConnectorType: "CCS"}
	database.DB.Create(&conn)
	session := models.Session{
		ID: "router-ses-1", ConnectorID: "router-conn-ses", UserID: user.ID, FleetID: "router-ses-f",
		VehicleID: vehicle.ID, StartTime: time.Now(), Status: "active",
	}
	database.DB.Create(&session)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/sessions/router-ses-1", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router get session by id, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_GetUserSessions_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "router-usersess-user", Email: "router-usersess@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/sessions", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router user sessions, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_GetUserFamily_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "router-family-user", Email: "router-family@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/family", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router user family, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_GetUserSustainability_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "router-sust-user", Email: "router-sust@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user)

	score := models.SustainabilityScore{UserID: user.ID, GreenScore: 75.0}
	database.DB.Create(&score)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/sustainability", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router user sustainability, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_FleetVehicles_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "router-fv-mgr", Email: "router-fv@test.com", Role: "admin"}
	database.DB.Create(&user)

	fleet := models.Fleet{ID: "router-fv-fleet", FleetManagerID: user.ID, Name: "FV Fleet"}
	database.DB.Create(&fleet)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/fleets/router-fv-fleet/vehicles?page=1", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router fleet vehicles, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_FleetSessions_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "router-fs-mgr", Email: "router-fs@test.com", Role: "admin"}
	database.DB.Create(&user)

	fleet := models.Fleet{ID: "router-fs-fleet", FleetManagerID: user.ID, Name: "FS Fleet"}
	database.DB.Create(&fleet)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/fleets/router-fs-fleet/sessions?page=1", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router fleet sessions, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_FleetCosts_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "router-fc-mgr", Email: "router-fc@test.com", Role: "admin"}
	database.DB.Create(&user)

	fleet := models.Fleet{ID: "router-fc-fleet", FleetManagerID: user.ID, Name: "FC Fleet"}
	database.DB.Create(&fleet)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/fleets/router-fc-fleet/costs", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router fleet costs, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_FleetUsage_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "router-fu-mgr", Email: "router-fu@test.com", Role: "admin"}
	database.DB.Create(&user)

	fleet := models.Fleet{ID: "router-fu-fleet", FleetManagerID: user.ID, Name: "FU Fleet"}
	database.DB.Create(&fleet)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/fleets/router-fu-fleet/usage", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router fleet usage, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_GetChargingStationById_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	loc := models.CPOLocation{Name: "GetById Station", OperatorID: "OP1", City: "City", Country: "IN"}
	database.DB.Create(&loc)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/charging-stations/"+strconv.FormatInt(loc.ID, 10), nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router get charging station by id, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_GetStationRates_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	loc := models.CPOLocation{Name: "Rates Station", OperatorID: "OP1", Latitude: 12.97, Longitude: 77.59}
	database.DB.Create(&loc)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/charging-stations/"+strconv.FormatInt(loc.ID, 10)+"/rates", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router station rates, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestRouter_GetBookingById_Integration(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "router-bk-user", Email: "router-bk@test.com", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "router-bk-f", FleetManagerID: user.ID, Name: "BK Fleet"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "router-bk-f", LicensePlate: "ROUTER-BK", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	conn := models.Connector{ID: "router-conn-bk", EVSEID: "router-evse-bk", ConnectorType: "CCS"}
	database.DB.Create(&conn)
	booking := models.Booking{
		ID: "router-bk-1", UserID: user.ID, VehicleID: vehicle.ID, ConnectorID: "router-conn-bk",
		BookingTime: time.Now().Add(2 * time.Hour), Status: "pending",
	}
	database.DB.Create(&booking)

	r := routes.SetupRouter()

	req := httptest.NewRequest(http.MethodGet, "/api/v1/bookings/router-bk-1", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for router get booking by id, got %d body=%s", w.Code, w.Body.String())
	}
}

