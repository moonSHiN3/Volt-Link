package handlers_test

import (
	"bytes"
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

func TestGetUsers_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users", map[string]string{"page": "1", "page_size": "5"})

	handlers.GetUsers(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetUser_InvalidID(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/invalid", nil)
	c.Params = gin.Params{{Key: "id", Value: "invalid"}}

	handlers.GetUser(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetUser_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/99999", nil)
	c.Params = gin.Params{{Key: "id", Value: "99999"}}

	handlers.GetUser(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetUser_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-get", Email: "u-get@user.test", Role: "driver"}
	database.DB.Create(&user)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10), nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.GetUser(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetFleets_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/fleets", map[string]string{"page": "1"})

	handlers.GetFleets(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetFleet_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/fleets/nonexistent", nil)
	c.Params = gin.Params{{Key: "id", Value: "nonexistent"}}

	handlers.GetFleet(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetFleet_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "fm", Email: "fm@fleet.test", Role: "admin"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-get", FleetManagerID: user.ID, Name: "Test Fleet"}
	database.DB.Create(&fleet)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/fleets/f-get", nil)
	c.Params = gin.Params{{Key: "id", Value: "f-get"}}

	handlers.GetFleet(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetBooking_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-bg", Email: "u-bg@booking.test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-bg", FleetManagerID: user.ID, Name: "f"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-bg", LicensePlate: "L", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.EVSE{ID: "ev-bg", LocationID: "loc"})
	database.DB.Create(&models.Connector{ID: "c-bg", EVSEID: "ev-bg", ConnectorType: "CCS"})
	booking := models.Booking{
		ID: "b-get", UserID: user.ID, VehicleID: vehicle.ID, ConnectorID: "c-bg",
		Status: "pending",
	}
	database.DB.Create(&booking)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/bookings/b-get", nil)
	c.Params = gin.Params{{Key: "id", Value: "b-get"}}

	handlers.GetBooking(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetSessions_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/sessions", map[string]string{"page": "1"})

	handlers.GetSessions(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetSession_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/sessions/nonexistent", nil)
	c.Params = gin.Params{{Key: "id", Value: "nonexistent"}}

	handlers.GetSession(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetVehicles_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/vehicles", map[string]string{"page": "1"})

	handlers.GetVehicles(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetVehicle_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/vehicles/99999", nil)
	c.Params = gin.Params{{Key: "id", Value: "99999"}}

	handlers.GetVehicle(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetChargingStations_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/charging-stations", map[string]string{"page": "1"})

	handlers.GetChargingStations(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestDeleteBooking_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-del", Email: "u-del@booking.test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-del", FleetManagerID: user.ID, Name: "f"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-del", LicensePlate: "L", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.EVSE{ID: "ev-del", LocationID: "loc"})
	database.DB.Create(&models.Connector{ID: "c-del", EVSEID: "ev-del", ConnectorType: "CCS"})
	booking := models.Booking{
		ID: "b-del", UserID: user.ID, VehicleID: vehicle.ID, ConnectorID: "c-del",
		Status: "pending",
	}
	database.DB.Create(&booking)

	c, w := helpers.NewGinTestContext(http.MethodDelete, "/api/v1/bookings/b-del", nil)
	c.Params = gin.Params{{Key: "id", Value: "b-del"}}

	handlers.DeleteBooking(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCreateUser_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	body := []byte(`{"name": "New User", "email": "new@test.com", "role": "driver"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users", body)

	handlers.CreateUser(c)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCreateFleet_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "fm", Email: "fm@fleet.test", Role: "admin"}
	database.DB.Create(&user)
	// Send only fleet fields; handler binds Fleet and DB uses fleet_manager_id (Manager nested validation is satisfied by existing user ref)
	body := []byte(`{"id": "f-new", "fleet_manager_id": ` + strconv.FormatInt(user.ID, 10) + `, "name": "New Fleet", "manager": {"name": "fm", "email": "fm@fleet.test", "role": "admin"}}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/fleets", body)

	handlers.CreateFleet(c)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCreateVehicle_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "vfm", Email: "vfm@test.com", Role: "admin"}
	database.DB.Create(&user)
	database.DB.Create(&models.Fleet{ID: "f-v", FleetManagerID: user.ID, Name: "V Fleet"})
	body := []byte(`{"fleet_id": "f-v", "license_plate": "PLATE1", "current_soc": 50}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/vehicles", body)

	handlers.CreateVehicle(c)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetChargingStation_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "cpo", Email: "cpo@test.com", Role: "CPO_MGR"}
	database.DB.Create(&user)
	loc := models.CPOLocation{ID: 1, CPOManagerUserID: user.ID, Name: "Station One", City: "City", Country: "IN", Latitude: 12.0, Longitude: 77.0}
	database.DB.Create(&loc)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/charging-stations/1", nil)
	c.Params = gin.Params{{Key: "id", Value: "1"}}

	handlers.GetChargingStation(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetChargingStation_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/charging-stations/99999", nil)
	c.Params = gin.Params{{Key: "id", Value: "99999"}}

	handlers.GetChargingStation(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetChargingStation_InvalidID(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/charging-stations/invalid", nil)
	c.Params = gin.Params{{Key: "id", Value: "invalid"}}

	handlers.GetChargingStation(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetLiveRates_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/b2c/live-rates", map[string]string{"lat": "12.97", "lng": "77.59"})

	handlers.GetLiveRates(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetLiveRates_MissingLat(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/b2c/live-rates", map[string]string{"lng": "77.59"})

	handlers.GetLiveRates(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetLiveRates_InvalidLat(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/b2c/live-rates", map[string]string{"lat": "not-a-number", "lng": "77.59"})

	handlers.GetLiveRates(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for invalid latitude, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetLiveRates_InvalidLng(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/b2c/live-rates", map[string]string{"lat": "12.97", "lng": "not-a-number"})

	handlers.GetLiveRates(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for invalid longitude, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetLiveRates_InvalidRadiusIsIgnored(t *testing.T) {
	helpers.SetupTestDB(t)
	// radius is non-numeric; handler should ignore it and still succeed.
	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/b2c/live-rates", map[string]string{"lat": "12.97", "lng": "77.59", "radius": "not-a-number"})

	handlers.GetLiveRates(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 when radius is invalid (ignored), got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetStationRates_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "cpo", Email: "cpo@station.test", Role: "CPO_MGR"}
	database.DB.Create(&user)
	loc := models.CPOLocation{ID: 2, CPOManagerUserID: user.ID, Name: "Rates Station", City: "City", Country: "IN", Latitude: 13.0, Longitude: 77.0}
	database.DB.Create(&loc)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/charging-stations/2/rates", nil)
	c.Params = gin.Params{{Key: "id", Value: "2"}}

	handlers.GetStationRates(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetChargingStations_WithLatLng(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "cpo2", Email: "cpo2@test.com", Role: "CPO_MGR"}
	database.DB.Create(&user)
	loc := models.CPOLocation{ID: 3, CPOManagerUserID: user.ID, Name: "Nearby", City: "City", Country: "IN", Latitude: 12.97, Longitude: 77.59}
	database.DB.Create(&loc)

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/charging-stations", map[string]string{"lat": "12.97", "lng": "77.59", "radius_km": "5", "page": "1", "page_size": "20"})

	handlers.GetChargingStations(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCreateStation_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "cpo-create", Email: "cpo-create@test.com", Role: "CPO_MGR"}
	database.DB.Create(&user)
	body := []byte(`{"cpo_manager_user_id": ` + strconv.FormatInt(user.ID, 10) + `, "name": "New Station", "city": "City", "country": "IN", "latitude": 12.0, "longitude": 77.0, "manager": {"name": "cpo-create", "email": "cpo-create@test.com", "role": "CPO_MGR"}}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/charging-stations", body)

	handlers.CreateStation(c)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetFamilyMembers_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "b2c-fm", Email: "b2c-fm@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/family", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.GetFamilyMembers(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateFleet_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "fm-upd", Email: "fm-upd@test", Role: "admin"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-upd", FleetManagerID: user.ID, Name: "Original"}
	database.DB.Create(&fleet)

	body := []byte(`{"name": "Updated Fleet", "description": "Updated", "manager": {"name": "fm-upd", "email": "fm-upd@test.com", "role": "admin"}}`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/fleets/f-upd", body)
	c.Params = gin.Params{{Key: "id", Value: "f-upd"}}

	handlers.UpdateFleet(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestDeleteFleet_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "fm-del", Email: "fm-del@test", Role: "admin"}
	database.DB.Create(&user)
	database.DB.Create(&models.Fleet{ID: "f-del-f", FleetManagerID: user.ID, Name: "To Delete"})

	c, w := helpers.NewGinTestContext(http.MethodDelete, "/api/v1/fleets/f-del-f", nil)
	c.Params = gin.Params{{Key: "id", Value: "f-del-f"}}

	handlers.DeleteFleet(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCreateFleet_BadRequest(t *testing.T) {
	helpers.SetupTestDB(t)
	body := []byte(`{"invalid-json`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/fleets", body)

	handlers.CreateFleet(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateFleet_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)
	body := []byte(`{"name": "Updated", "manager": {"name": "fm", "email": "fm@test.com", "role": "admin"}}`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/fleets/nonexistent", body)
	c.Params = gin.Params{{Key: "id", Value: "nonexistent"}}

	handlers.UpdateFleet(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateFleet_BadRequest(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "fm-upd-bad", Email: "fm-upd-bad@test", Role: "admin"}
	database.DB.Create(&user)
	database.DB.Create(&models.Fleet{ID: "f-upd-bad", FleetManagerID: user.ID, Name: "Original"})

	body := []byte(`{"invalid-json`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/fleets/f-upd-bad", body)
	c.Params = gin.Params{{Key: "id", Value: "f-upd-bad"}}

	handlers.UpdateFleet(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateUser_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-upd", Email: "u-upd@test", Role: "driver"}
	database.DB.Create(&user)

	body := []byte(`{"name": "Updated Name", "email": "updated@test.com", "role": "driver"}`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/users/"+strconv.FormatInt(user.ID, 10), body)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.UpdateUser(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestDeleteUser_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-del", Email: "u-del@test", Role: "driver"}
	database.DB.Create(&user)

	c, w := helpers.NewGinTestContext(http.MethodDelete, "/api/v1/users/"+strconv.FormatInt(user.ID, 10), nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.DeleteUser(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateVehicle_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "vfm-upd", Email: "vfm-upd@test", Role: "admin"}
	database.DB.Create(&user)
	database.DB.Create(&models.Fleet{ID: "f-v-upd", FleetManagerID: user.ID, Name: "V Fleet"})
	vehicle := models.Vehicle{FleetID: "f-v-upd", LicensePlate: "PLATE-UPD", CurrentSoc: 50}
	database.DB.Create(&vehicle)

	body := []byte(`{"current_soc": 80}`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/vehicles/"+strconv.FormatUint(uint64(vehicle.ID), 10), body)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatUint(uint64(vehicle.ID), 10)}}

	handlers.UpdateVehicle(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestDeleteVehicle_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "vfm-del", Email: "vfm-del@test", Role: "admin"}
	database.DB.Create(&user)
	database.DB.Create(&models.Fleet{ID: "f-v-del", FleetManagerID: user.ID, Name: "V Fleet"})
	vehicle := models.Vehicle{FleetID: "f-v-del", LicensePlate: "PLATE-DEL", CurrentSoc: 50}
	database.DB.Create(&vehicle)

	c, w := helpers.NewGinTestContext(http.MethodDelete, "/api/v1/vehicles/"+strconv.FormatUint(uint64(vehicle.ID), 10), nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatUint(uint64(vehicle.ID), 10)}}

	handlers.DeleteVehicle(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetGridLocations_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/discoms/d1/grid-locations", map[string]string{"page": "1"})
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}}

	handlers.GetGridLocations(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetGridLocation_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "discom", Email: "discom@test", Role: "DISCOM_MGR"}
	database.DB.Create(&user)
	loc := models.GridLocation{ID: "gl1", DiscomManagerUserID: user.ID, Name: "Grid Loc 1"}
	database.DB.Create(&loc)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/discoms/d1/grid-locations/gl1", nil)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}, {Key: "id", Value: "gl1"}}

	handlers.GetGridLocation(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetDiscomDashboard_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/discoms/d1/dashboard", nil)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}}

	handlers.GetDiscomDashboard(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetEnergySources_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/energy-sources", map[string]string{"page": "1"})

	handlers.GetEnergySources(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetAlerts_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "fm-a", Email: "fm-a@test.com", Role: "admin"}
	database.DB.Create(&user)
	database.DB.Create(&models.Fleet{ID: "f-alerts", FleetManagerID: user.ID, Name: "Fleet Alerts"})

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/fleets/f-alerts/alerts", map[string]string{"page": "1"})
	c.Params = gin.Params{{Key: "id", Value: "f-alerts"}}

	handlers.GetAlerts(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestMarkAlertRead_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContext(http.MethodPatch, "/api/v1/fleets/f1/alerts/unknown/read", nil)
	c.Params = gin.Params{{Key: "id", Value: "f1"}, {Key: "alert_id", Value: "unknown"}}

	handlers.MarkAlertRead(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404 for missing alert, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestMarkAllAlertsRead_FleetScoped(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "fm-a2", Email: "fm-a2@test.com", Role: "admin"}
	database.DB.Create(&user)
	database.DB.Create(&models.Fleet{ID: "f-a1", FleetManagerID: user.ID, Name: "Fleet A1"})
	database.DB.Create(&models.Fleet{ID: "f-a2", FleetManagerID: user.ID, Name: "Fleet A2"})

	// Seed unread alerts for two fleets with explicit IDs to avoid unique constraint issues.
	alerts := []models.Alert{
		{ID: "a1-1", FleetID: "f-a1", Message: "A1-1", IsRead: false},
		{ID: "a1-2", FleetID: "f-a1", Message: "A1-2", IsRead: false},
		{ID: "a2-1", FleetID: "f-a2", Message: "A2-1", IsRead: false},
	}
	for i := range alerts {
		if err := database.DB.Create(&alerts[i]).Error; err != nil {
			t.Fatalf("create alert %d: %v", i, err)
		}
	}

	c, w := helpers.NewGinTestContext(http.MethodPatch, "/api/v1/fleets/f-a1/alerts/read-all", nil)
	c.Params = gin.Params{{Key: "id", Value: "f-a1"}}

	handlers.MarkAllAlertsRead(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for mark-all, got %d body=%s", w.Code, w.Body.String())
	}

	// Verify only f-a1 alerts are marked as read
	var remaining int64
	if err := database.DB.Model(&models.Alert{}).Where("fleet_id = ? AND is_read = ?", "f-a1", false).Count(&remaining).Error; err != nil {
		t.Fatalf("count remaining f-a1 alerts: %v", err)
	}
	if remaining != 0 {
		t.Fatalf("expected all f-a1 alerts to be read, remaining=%d", remaining)
	}
	var unreadA2 int64
	if err := database.DB.Model(&models.Alert{}).Where("fleet_id = ? AND is_read = ?", "f-a2", false).Count(&unreadA2).Error; err != nil {
		t.Fatalf("count remaining f-a2 alerts: %v", err)
	}
	if unreadA2 != 1 {
		t.Fatalf("expected f-a2 alerts to remain unread, unreadA2=%d", unreadA2)
	}
}

func TestGetFleetVehicles_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "fm-v", Email: "fm-v@test.com", Role: "admin"}
	database.DB.Create(&user)
	database.DB.Create(&models.Fleet{ID: "f-veh", FleetManagerID: user.ID, Name: "Fleet Vehicles"})
	database.DB.Create(&models.Vehicle{FleetID: "f-veh", LicensePlate: "V1", CurrentSoc: 50})

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/fleets/f-veh/vehicles", map[string]string{"page": "1"})
	c.Params = gin.Params{{Key: "id", Value: "f-veh"}}

	handlers.GetFleetVehicles(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetVehicle_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "vfm2", Email: "vfm2@test.com", Role: "admin"}
	database.DB.Create(&user)
	database.DB.Create(&models.Fleet{ID: "f-v2", FleetManagerID: user.ID, Name: "V2"})
	vehicle := models.Vehicle{FleetID: "f-v2", LicensePlate: "V2", CurrentSoc: 60}
	database.DB.Create(&vehicle)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/vehicles/"+strconv.FormatUint(uint64(vehicle.ID), 10), nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatUint(uint64(vehicle.ID), 10)}}

	handlers.GetVehicle(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCreateGridLocation_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "discom-gl", Email: "discom-gl@test.com", Role: "DISCOM_MGR"}
	database.DB.Create(&user)
	body := []byte(`{"id": "gl-new", "discom_manager_user_id": ` + strconv.FormatInt(user.ID, 10) + `, "name": "New Grid Loc", "manager": {"name": "discom-gl", "email": "discom-gl@test.com", "role": "DISCOM_MGR"}}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/discoms/d1/grid-locations", body)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}}

	handlers.CreateGridLocation(c)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetFleetSessions_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "fm-sess", Email: "fm-sess@test.com", Role: "admin"}
	database.DB.Create(&user)
	database.DB.Create(&models.Fleet{ID: "f-sess", FleetManagerID: user.ID, Name: "Sessions Fleet"})

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/fleets/f-sess/sessions", map[string]string{"page": "1"})
	c.Params = gin.Params{{Key: "id", Value: "f-sess"}}

	handlers.GetFleetSessions(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetRecommendation_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "rec", Email: "rec@test.com", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-rec", FleetManagerID: user.ID, Name: "Rec Fleet"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-rec", LicensePlate: "R1", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.AIRecommendation{ID: "rec1", VehicleID: &vehicle.ID, UserID: user.ID, Type: "charging", Status: "pending"})

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/recommendations/rec1", nil)
	c.Params = gin.Params{{Key: "id", Value: "rec1"}}

	handlers.GetRecommendation(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetVehicleRecommendations_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "vr", Email: "vr@test.com", Role: "driver"}
	database.DB.Create(&user)
	database.DB.Create(&models.Fleet{ID: "f-vr", FleetManagerID: user.ID, Name: "VR Fleet"})
	vehicle := models.Vehicle{FleetID: "f-vr", LicensePlate: "VR1", CurrentSoc: 50}
	database.DB.Create(&vehicle)

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/vehicles/"+strconv.FormatUint(uint64(vehicle.ID), 10)+"/recommendations", map[string]string{"page": "1"})
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatUint(uint64(vehicle.ID), 10)}}

	handlers.GetVehicleRecommendations(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetFleetCosts_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "fm-cost", Email: "fm-cost@test.com", Role: "admin"}
	database.DB.Create(&user)
	database.DB.Create(&models.Fleet{ID: "f-cost", FleetManagerID: user.ID, Name: "Cost Fleet"})

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/fleets/f-cost/costs", map[string]string{"page": "1"})
	c.Params = gin.Params{{Key: "id", Value: "f-cost"}}

	handlers.GetFleetCosts(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetFleetUsage_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "fm-usage", Email: "fm-usage@test.com", Role: "admin"}
	database.DB.Create(&user)
	database.DB.Create(&models.Fleet{ID: "f-usage", FleetManagerID: user.ID, Name: "Usage Fleet"})

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/fleets/f-usage/usage", map[string]string{"page": "1"})
	c.Params = gin.Params{{Key: "id", Value: "f-usage"}}

	handlers.GetFleetUsage(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestMarkAlertRead_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "fm-alert", Email: "fm-alert@test.com", Role: "admin"}
	database.DB.Create(&user)
	database.DB.Create(&models.Fleet{ID: "f-alert", FleetManagerID: user.ID, Name: "Alert Fleet"})
	database.DB.Create(&models.Alert{ID: "alert-1", FleetID: "f-alert", Message: "Low battery", IsRead: false})

	c, w := helpers.NewGinTestContext(http.MethodPatch, "/api/v1/fleets/f-alert/alerts/alert-1/read", nil)
	c.Params = gin.Params{{Key: "id", Value: "f-alert"}, {Key: "alert_id", Value: "alert-1"}}

	handlers.MarkAlertRead(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestMarkAllAlertsRead_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "fm-allalert", Email: "fm-allalert@test.com", Role: "admin"}
	database.DB.Create(&user)
	database.DB.Create(&models.Fleet{ID: "f-allalert", FleetManagerID: user.ID, Name: "Fleet"})

	c, w := helpers.NewGinTestContext(http.MethodPatch, "/api/v1/fleets/f-allalert/alerts/read-all", nil)
	c.Params = gin.Params{{Key: "id", Value: "f-allalert"}}

	handlers.MarkAllAlertsRead(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetSustainabilityScore_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "b2c-sus", Email: "b2c-sus@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user)
	database.DB.Create(&models.SustainabilityScore{UserID: user.ID, GreenScore: 85})

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/sustainability", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.GetSustainabilityScore(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCreateStationRating_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "cpo-r", Email: "cpo-r@test.com", Role: "CPO_MGR"}
	database.DB.Create(&user)
	loc := models.CPOLocation{ID: 10, CPOManagerUserID: user.ID, Name: "Rate Station", City: "City", Country: "IN", Latitude: 12.0, Longitude: 77.0}
	database.DB.Create(&loc)

	body := []byte(`{"user_id": ` + strconv.FormatInt(user.ID, 10) + `, "rating": 5, "comment": "Great station"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/charging-stations/10/ratings", body)
	c.Params = gin.Params{{Key: "id", Value: "10"}}

	handlers.CreateStationRating(c)

	if w.Code != http.StatusOK && w.Code != http.StatusCreated {
		t.Fatalf("expected 200 or 201, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestAddFamilyMember_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "b2c-fam", Email: "b2c-fam@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user)

	body := []byte(`{"name": "Child", "relation": "child", "phone": "+911234567890", "user": {"name": "b2c-fam", "email": "b2c-fam@test.com", "role": "B2C_CUSTOMER"}}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/family", body)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.AddFamilyMember(c)

	if w.Code != http.StatusOK && w.Code != http.StatusCreated {
		t.Fatalf("expected 200 or 201, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetSessionByBookingID_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-bs2", Email: "u-bs2@test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-bs2", FleetManagerID: user.ID, Name: "f1"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-bs2", LicensePlate: "LP2", CurrentSoc: 40}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.EVSE{ID: "ev-bs2", LocationID: "loc-bs2"})
	database.DB.Create(&models.Connector{ID: "con-bs2", EVSEID: "ev-bs2", ConnectorType: "CCS"})
	booking := models.Booking{ID: "BK-BS2", UserID: user.ID, VehicleID: vehicle.ID, ConnectorID: "con-bs2", BookingTime: time.Now(), Status: "active"}
	database.DB.Create(&booking)
	database.DB.Create(&models.Session{ID: "SES-BS2", BookingID: "BK-BS2", ConnectorID: "con-bs2", UserID: user.ID, FleetID: "f-bs2", VehicleID: vehicle.ID, StartTime: time.Now(), Status: "active", StationName: "Hub"})

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/bookings/BK-BS2/session", nil)
	c.Params = gin.Params{{Key: "id", Value: "BK-BS2"}}

	handlers.GetSessionByBookingID(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetExtendedVehicle_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "vfm-ex", Email: "vfm-ex@test.com", Role: "admin"}
	database.DB.Create(&user)
	database.DB.Create(&models.Fleet{ID: "f-ex", FleetManagerID: user.ID, Name: "Ex Fleet"})
	vehicle := models.Vehicle{FleetID: "f-ex", LicensePlate: "EX1", CurrentSoc: 70}
	database.DB.Create(&vehicle)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/vehicles/"+strconv.FormatUint(uint64(vehicle.ID), 10)+"/extended", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatUint(uint64(vehicle.ID), 10)}}

	handlers.GetExtendedVehicle(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestDeleteFamilyMember_InvalidIDs(t *testing.T) {
	helpers.SetupTestDB(t)

	c, w := helpers.NewGinTestContext(http.MethodDelete, "/api/v1/users/invalid/family/invalid", nil)
	c.Params = gin.Params{{Key: "id", Value: "invalid"}, {Key: "fid", Value: "invalid"}}

	handlers.DeleteFamilyMember(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetSustainabilityScore_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "b2c-nosus", Email: "b2c-nosus@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/sustainability", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.GetSustainabilityScore(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetSustainabilityScore_InvalidID(t *testing.T) {
	helpers.SetupTestDB(t)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/invalid/sustainability", nil)
	c.Params = gin.Params{{Key: "id", Value: "invalid"}}

	handlers.GetSustainabilityScore(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestInitializeSustainabilityScore_NewUser(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "new-sus-user", Email: "new-sus@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user)

	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/sustainability", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.InitializeSustainabilityScore(c)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d body=%s", w.Code, w.Body.String())
	}

	var score models.SustainabilityScore
	if err := database.DB.Where("user_id = ?", user.ID).First(&score).Error; err != nil {
		t.Fatalf("sustainability score not created: %v", err)
	}
	if score.GreenScore != 0 {
		t.Fatalf("expected initial green score 0, got %f", score.GreenScore)
	}
}

func TestInitializeSustainabilityScore_ExistingScore(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "existing-sus", Email: "existing-sus@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user)
	database.DB.Create(&models.SustainabilityScore{UserID: user.ID, GreenScore: 75.5, CarbonSavedKg: 50.0})

	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/sustainability", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.InitializeSustainabilityScore(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestInitializeSustainabilityScore_UserNotFound(t *testing.T) {
	helpers.SetupTestDB(t)

	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/99999/sustainability", nil)
	c.Params = gin.Params{{Key: "id", Value: "99999"}}

	handlers.InitializeSustainabilityScore(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestInitializeSustainabilityScore_InvalidID(t *testing.T) {
	helpers.SetupTestDB(t)

	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/invalid/sustainability", nil)
	c.Params = gin.Params{{Key: "id", Value: "invalid"}}

	handlers.InitializeSustainabilityScore(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetSustainabilityLeaderboard_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	users := []models.User{
		{Name: "leader1", Email: "leader1@test.com", Role: "B2C_CUSTOMER"},
		{Name: "leader2", Email: "leader2@test.com", Role: "B2C_CUSTOMER"},
		{Name: "leader3", Email: "leader3@test.com", Role: "B2C_CUSTOMER"},
	}
	for i := range users {
		database.DB.Create(&users[i])
	}

	scores := []models.SustainabilityScore{
		{UserID: users[0].ID, GreenScore: 95.0, CarbonSavedKg: 200.0, RenewablePercent: 90.0, TotalSessionCount: 50},
		{UserID: users[1].ID, GreenScore: 80.0, CarbonSavedKg: 150.0, RenewablePercent: 70.0, TotalSessionCount: 35},
		{UserID: users[2].ID, GreenScore: 65.0, CarbonSavedKg: 100.0, RenewablePercent: 50.0, TotalSessionCount: 20},
	}
	for _, s := range scores {
		database.DB.Create(&s)
	}

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users/sustainability/leaderboard", map[string]string{"limit": "10"})

	handlers.GetSustainabilityLeaderboard(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetSustainabilityLeaderboard_Empty(t *testing.T) {
	helpers.SetupTestDB(t)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/sustainability/leaderboard", nil)

	handlers.GetSustainabilityLeaderboard(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetSustainabilityLeaderboard_WithLimit(t *testing.T) {
	helpers.SetupTestDB(t)

	for i := 0; i < 15; i++ {
		user := models.User{Name: "lb-user-" + strconv.Itoa(i), Email: "lb-user-" + strconv.Itoa(i) + "@test.com", Role: "B2C_CUSTOMER"}
		database.DB.Create(&user)
		database.DB.Create(&models.SustainabilityScore{UserID: user.ID, GreenScore: float64(100 - i), CarbonSavedKg: float64(i * 10)})
	}

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users/sustainability/leaderboard", map[string]string{"limit": "5"})

	handlers.GetSustainabilityLeaderboard(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateStation_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "cpo-upd", Email: "cpo-upd@test.com", Role: "CPO_MGR"}
	database.DB.Create(&user)
	loc := models.CPOLocation{ID: 21, CPOManagerUserID: user.ID, Name: "Old Station", City: "City", Country: "IN", Latitude: 12.0, Longitude: 77.0}
	database.DB.Create(&loc)

	body := []byte(`{"cpo_manager_user_id": ` + strconv.FormatInt(user.ID, 10) + `, "name": "Updated Station", "city": "New City", "country": "IN", "manager": {"name": "cpo-upd", "email": "cpo-upd@test.com", "role": "CPO_MGR"}}`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/charging-stations/21", body)
	c.Params = gin.Params{{Key: "id", Value: "21"}}

	handlers.UpdateStation(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestDeleteStation_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "cpo-del-st", Email: "cpo-del-st@test.com", Role: "CPO_MGR"}
	database.DB.Create(&user)
	loc := models.CPOLocation{ID: 22, CPOManagerUserID: user.ID, Name: "To Delete", City: "City", Country: "IN", Latitude: 12.0, Longitude: 77.0}
	database.DB.Create(&loc)

	c, w := helpers.NewGinTestContext(http.MethodDelete, "/api/v1/charging-stations/22", nil)
	c.Params = gin.Params{{Key: "id", Value: "22"}}

	handlers.DeleteStation(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetStationSlots_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "cpo-slots", Email: "cpo-slots@test.com", Role: "CPO_MGR"}
	database.DB.Create(&user)
	loc := models.CPOLocation{ID: 23, CPOManagerUserID: user.ID, Name: "Slots Station", City: "City", Country: "IN", Latitude: 12.0, Longitude: 77.0, OperatorID: "OP"}
	database.DB.Create(&loc)

	evse := models.EVSE{ID: "ev-slots", LocationID: "23"}
	database.DB.Create(&evse)
	conn := models.Connector{ID: "conn-slots", EVSEID: evse.ID, ConnectorType: "CCS", PowerKw: 50}
	database.DB.Create(&conn)

	q := map[string]string{"date": "2025-01-01"}
	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/charging-stations/23/slots", q)
	c.Params = gin.Params{{Key: "id", Value: "23"}}

	handlers.GetStationSlots(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
	if !bytes.Contains(w.Body.Bytes(), []byte(`"slots"`)) {
		t.Fatalf("expected slots in response, got %s", w.Body.String())
	}
}
