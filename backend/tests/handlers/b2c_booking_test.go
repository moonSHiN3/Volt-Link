package handlers_test

import (
	"encoding/json"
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

func TestCancelBooking_UnknownFieldRejected(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-cancel-extra", Email: "u-cancel-extra@b2c.test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-cancel-extra", FleetManagerID: user.ID, Name: "f1"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-cancel-extra", LicensePlate: "L1", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.EVSE{ID: "ev-cancel-extra", LocationID: "loc1"})
	database.DB.Create(&models.Connector{ID: "c-cancel-extra", EVSEID: "ev-cancel-extra", ConnectorType: "CCS"})
	booking := models.Booking{
		ID: "bc-extra", UserID: user.ID, VehicleID: vehicle.ID, ConnectorID: "c-cancel-extra",
		BookingTime: time.Now().Add(2 * time.Hour), Status: "pending",
	}
	database.DB.Create(&booking)

	// strictBindJSON should reject this because of the extra "unexpected" field.
	body := []byte(`{"reason": "changed", "unexpected": "field"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/bookings/bc-extra/cancel", body)
	c.Params = gin.Params{{Key: "id", Value: "bc-extra"}}

	handlers.CancelBooking(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for unknown field, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCancelBooking_PenaltyAppliedWithinWindow(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-cancel-penalty", Email: "u-cancel-penalty@b2c.test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-cancel-penalty", FleetManagerID: user.ID, Name: "f1"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-cancel-penalty", LicensePlate: "LP", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.EVSE{ID: "ev-cancel-penalty", LocationID: "loc1"})
	database.DB.Create(&models.Connector{ID: "c-cancel-penalty", EVSEID: "ev-cancel-penalty", ConnectorType: "CCS"})

	// Booking time within 30 minutes from now → penalty should be applied.
	booking := models.Booking{
		ID: "bc-penalty", UserID: user.ID, VehicleID: vehicle.ID, ConnectorID: "c-cancel-penalty",
		BookingTime: time.Now().Add(10 * time.Minute), Status: "pending",
	}
	database.DB.Create(&booking)

	body := []byte(`{"reason": "late cancel"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/bookings/bc-penalty/cancel", body)
	c.Params = gin.Params{{Key: "id", Value: "bc-penalty"}}

	handlers.CancelBooking(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var resp struct {
		PenaltyAmount float64 `json:"penalty_amount"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("decode response: %v body=%s", err, w.Body.String())
	}
	if resp.PenaltyAmount <= 0 {
		t.Fatalf("expected positive penalty amount, got %f", resp.PenaltyAmount)
	}
}

func TestCancelBooking_NoPenaltyOutsideWindow(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-cancel-nopen", Email: "u-cancel-nopen@b2c.test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-cancel-nopen", FleetManagerID: user.ID, Name: "f1"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-cancel-nopen", LicensePlate: "LP2", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.EVSE{ID: "ev-cancel-nopen", LocationID: "loc1"})
	database.DB.Create(&models.Connector{ID: "c-cancel-nopen", EVSEID: "ev-cancel-nopen", ConnectorType: "CCS"})

	// Booking time far enough in the future → no penalty.
	booking := models.Booking{
		ID: "bc-nopen", UserID: user.ID, VehicleID: vehicle.ID, ConnectorID: "c-cancel-nopen",
		BookingTime: time.Now().Add(2 * time.Hour), Status: "pending",
	}
	database.DB.Create(&booking)

	body := []byte(`{"reason": "early cancel"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/bookings/bc-nopen/cancel", body)
	c.Params = gin.Params{{Key: "id", Value: "bc-nopen"}}

	handlers.CancelBooking(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var resp struct {
		PenaltyAmount float64 `json:"penalty_amount"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("decode response: %v body=%s", err, w.Body.String())
	}
	if resp.PenaltyAmount != 0 {
		t.Fatalf("expected no penalty, got %f", resp.PenaltyAmount)
	}
}
