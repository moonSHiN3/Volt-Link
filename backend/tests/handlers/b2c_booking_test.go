package handlers_test

import (
	"net/http"
	"testing"
	"time"

	"github.com/gin-gonic/gin"

	"voltlink-backend/database"
	"voltlink-backend/handlers"
	"voltlink-backend/models"
	"voltlink-backend/tests/helpers"
)

func TestCancelBooking_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)
	body := []byte(`{"reason": "changed mind"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/bookings/nonexistent/cancel", body)
	c.Params = gin.Params{{Key: "id", Value: "nonexistent"}}

	handlers.CancelBooking(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCancelBooking_AlreadyCancelled(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-already", Email: "u-already@b2c.test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-already", FleetManagerID: user.ID, Name: "f1"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-already", LicensePlate: "L1", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.EVSE{ID: "ev-already", LocationID: "loc1"})
	database.DB.Create(&models.Connector{ID: "c-already", EVSEID: "ev-already", ConnectorType: "CCS"})
	now := time.Now()
	booking := models.Booking{
		ID: "bc-already", UserID: user.ID, VehicleID: vehicle.ID, ConnectorID: "c-already",
		BookingTime: now.Add(2 * time.Hour), Status: "cancelled",
	}
	database.DB.Create(&booking)

	body := []byte(`{"reason": "again"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/bookings/bc-already/cancel", body)
	c.Params = gin.Params{{Key: "id", Value: "bc-already"}}

	handlers.CancelBooking(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 (already cancelled), got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCancelBooking_CannotCancelCompleted(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-done", Email: "u-done@b2c.test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-done", FleetManagerID: user.ID, Name: "f2"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-done", LicensePlate: "L2", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.EVSE{ID: "ev-done", LocationID: "loc2"})
	database.DB.Create(&models.Connector{ID: "c-done", EVSEID: "ev-done", ConnectorType: "CCS"})
	booking := models.Booking{
		ID: "bc-done", UserID: user.ID, VehicleID: vehicle.ID, ConnectorID: "c-done",
		BookingTime: time.Now().Add(-2 * time.Hour), Status: "completed",
	}
	database.DB.Create(&booking)

	body := []byte(`{"reason": "oops"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/bookings/bc-done/cancel", body)
	c.Params = gin.Params{{Key: "id", Value: "bc-done"}}

	handlers.CancelBooking(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 (cannot cancel completed), got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCancelBooking_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-cancel-ok", Email: "u-cancel-ok@b2c.test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-cancel-ok", FleetManagerID: user.ID, Name: "f1"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-cancel-ok", LicensePlate: "L1", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.EVSE{ID: "ev-cancel-ok", LocationID: "loc1"})
	database.DB.Create(&models.Connector{ID: "c-cancel-ok", EVSEID: "ev-cancel-ok", ConnectorType: "CCS"})
	booking := models.Booking{
		ID: "bc-ok", UserID: user.ID, VehicleID: vehicle.ID, ConnectorID: "c-cancel-ok",
		BookingTime: time.Now().Add(2 * time.Hour), Status: "pending",
	}
	database.DB.Create(&booking)

	body := []byte(`{"reason": "schedule change"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/bookings/bc-ok/cancel", body)
	c.Params = gin.Params{{Key: "id", Value: "bc-ok"}}

	handlers.CancelBooking(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}
