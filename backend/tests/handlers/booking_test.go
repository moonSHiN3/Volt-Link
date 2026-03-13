package handlers_test

import (
	"bytes"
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

func TestGetBooking_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/bookings/nonexistent-id", nil)
	c.Params = gin.Params{{Key: "id", Value: "nonexistent-id"}}

	handlers.GetBooking(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateBooking_NoFieldsToUpdate(t *testing.T) {
	helpers.SetupTestDB(t)
	// Create minimal booking so UpdateBooking finds a record
	user := models.User{Name: "u-nofields", Email: "u-nofields@booking.test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-nofields", FleetManagerID: user.ID, Name: "fnf"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-nofields", LicensePlate: "LNF", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	evse := models.EVSE{ID: "ev-nofields", LocationID: "loc1"}
	database.DB.Create(&evse)
	conn := models.Connector{ID: "c-nofields", EVSEID: "ev-nofields", ConnectorType: "CCS"}
	database.DB.Create(&conn)
	booking := models.Booking{
		ID: "b-nofields", UserID: user.ID, VehicleID: vehicle.ID, ConnectorID: "c-nofields",
		BookingTime: time.Now().Add(2 * time.Hour), Status: "pending",
	}
	database.DB.Create(&booking)

	body := []byte(`{}`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/bookings/b-nofields", body)
	c.Params = gin.Params{{Key: "id", Value: "b-nofields"}}

	handlers.UpdateBooking(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 (no fields to update), got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateBooking_ForbiddenStatusCancelled(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-forbid", Email: "u-forbid-cancel@booking.test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-forbid-c", FleetManagerID: user.ID, Name: "f2"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-forbid-c", LicensePlate: "L2", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	evse := models.EVSE{ID: "ev-forbid-c", LocationID: "loc2"}
	database.DB.Create(&evse)
	database.DB.Create(&models.Connector{ID: "c-forbid-c", EVSEID: "ev-forbid-c", ConnectorType: "CCS"})
	booking := models.Booking{
		ID: "b-forbid-c", UserID: user.ID, VehicleID: vehicle.ID, ConnectorID: "c-forbid-c",
		BookingTime: time.Now().Add(2 * time.Hour), Status: "pending",
	}
	database.DB.Create(&booking)

	body := []byte(`{"status": "cancelled"}`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/bookings/b-forbid-c", body)
	c.Params = gin.Params{{Key: "id", Value: "b-forbid-c"}}

	handlers.UpdateBooking(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 (status cannot be set to cancelled), got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateBooking_ForbiddenStatusCompleted(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-forbid-done", Email: "u-forbid-done@booking.test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-forbid-d", FleetManagerID: user.ID, Name: "f3"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-forbid-d", LicensePlate: "L3", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	evse := models.EVSE{ID: "ev-forbid-d", LocationID: "loc3"}
	database.DB.Create(&evse)
	database.DB.Create(&models.Connector{ID: "c-forbid-d", EVSEID: "ev-forbid-d", ConnectorType: "CCS"})
	booking := models.Booking{
		ID: "b-forbid-d", UserID: user.ID, VehicleID: vehicle.ID, ConnectorID: "c-forbid-d",
		BookingTime: time.Now().Add(2 * time.Hour), Status: "pending",
	}
	database.DB.Create(&booking)

	body := []byte(`{"status": "completed"}`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/bookings/b-forbid-d", body)
	c.Params = gin.Params{{Key: "id", Value: "b-forbid-d"}}

	handlers.UpdateBooking(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 (status cannot be set to completed), got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetBookings_EmptyWithPagination(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/bookings", map[string]string{"page": "1", "page_size": "10"})

	handlers.GetBookings(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
	// Response should have data array and pagination meta
	if !bytes.Contains(w.Body.Bytes(), []byte(`"pagination"`)) {
		t.Fatalf("expected pagination in response: %s", w.Body.String())
	}
}

func TestUpdateBooking_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-upd", Email: "u-upd@booking.test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-upd", FleetManagerID: user.ID, Name: "fupd"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-upd", LicensePlate: "LUP", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.EVSE{ID: "ev-upd", LocationID: "locupd"})
	database.DB.Create(&models.Connector{ID: "c-upd", EVSEID: "ev-upd", ConnectorType: "CCS"})
	booking := models.Booking{
		ID: "b-upd", UserID: user.ID, VehicleID: vehicle.ID, ConnectorID: "c-upd",
		BookingTime: time.Now().Add(2 * time.Hour), Status: "pending",
	}
	database.DB.Create(&booking)

	newTime := time.Now().Add(3 * time.Hour).UTC()
	body := []byte(`{"booking_time": "` + newTime.Format(time.RFC3339) + `", "status": "confirmed"}`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/bookings/b-upd", body)
	c.Params = gin.Params{{Key: "id", Value: "b-upd"}}

	handlers.UpdateBooking(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCreateBooking_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-create", Email: "u-create@booking.test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-create", FleetManagerID: user.ID, Name: "fcreate"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-create", LicensePlate: "LCR", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.EVSE{ID: "ev-create", LocationID: "loccreate"})
	database.DB.Create(&models.Connector{ID: "c-create", EVSEID: "ev-create", ConnectorType: "CCS"})

	bt := time.Now().Add(2 * time.Hour).UTC()
	body := []byte(`{"user_id": ` + strconv.FormatInt(user.ID, 10) + `, "vehicle_id": ` + strconv.FormatUint(uint64(vehicle.ID), 10) + `, "connector_id": "c-create", "booking_time": "` + bt.Format(time.RFC3339) + `"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/bookings", body)

	handlers.CreateBooking(c)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCreateBooking_MissingRequiredFields(t *testing.T) {
	helpers.SetupTestDB(t)
	// Valid connector/vehicle/user graph but body is missing required fields.
	user := models.User{Name: "u-missing", Email: "u-missing@booking.test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-missing", FleetManagerID: user.ID, Name: "fmissing"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-missing", LicensePlate: "LM", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.EVSE{ID: "ev-missing", LocationID: "locmissing"})
	database.DB.Create(&models.Connector{ID: "c-missing", EVSEID: "ev-missing", ConnectorType: "CCS"})

	// Body omits user_id/vehicle_id/connector_id/booking_time so handler should reject it.
	body := []byte(`{}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/bookings", body)

	handlers.CreateBooking(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for missing required fields, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCreateBooking_UnknownFieldRejected(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-unknown", Email: "u-unknown@booking.test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-unknown", FleetManagerID: user.ID, Name: "funknown"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-unknown", LicensePlate: "LU", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.EVSE{ID: "ev-unknown", LocationID: "locunknown"})
	database.DB.Create(&models.Connector{ID: "c-unknown", EVSEID: "ev-unknown", ConnectorType: "CCS"})

	bt := time.Now().Add(1 * time.Hour).UTC()
	// strictBindJSON should fail because of the extra "extra_field".
	body := []byte(`{"user_id": ` + strconv.FormatInt(user.ID, 10) + `, "vehicle_id": ` + strconv.FormatUint(uint64(vehicle.ID), 10) + `, "connector_id": "c-unknown", "booking_time": "` + bt.Format(time.RFC3339) + `", "extra_field": "not-allowed"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/bookings", body)

	handlers.CreateBooking(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for unknown field, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateBooking_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)
	// Body is otherwise valid but the booking id does not exist.
	newTime := time.Now().Add(2 * time.Hour).UTC()
	body := []byte(`{"booking_time": "` + newTime.Format(time.RFC3339) + `"}`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/bookings/does-not-exist", body)
	c.Params = gin.Params{{Key: "id", Value: "does-not-exist"}}

	handlers.UpdateBooking(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404 for missing booking, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateBooking_UnknownFieldRejected(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-upd-unknown", Email: "u-upd-unknown@booking.test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-upd-unknown", FleetManagerID: user.ID, Name: "fupd2"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-upd-unknown", LicensePlate: "LUP2", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.EVSE{ID: "ev-upd-unknown", LocationID: "locupd2"})
	database.DB.Create(&models.Connector{ID: "c-upd-unknown", EVSEID: "ev-upd-unknown", ConnectorType: "CCS"})
	booking := models.Booking{
		ID: "b-upd-unknown", UserID: user.ID, VehicleID: vehicle.ID, ConnectorID: "c-upd-unknown",
		BookingTime: time.Now().Add(2 * time.Hour), Status: "pending",
	}
	database.DB.Create(&booking)

	body := []byte(`{"status": "confirmed", "extra_field": "not-allowed"}`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/bookings/b-upd-unknown", body)
	c.Params = gin.Params{{Key: "id", Value: "b-upd-unknown"}}

	handlers.UpdateBooking(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for unknown field in update, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetBookings_FilterByUserAndStatus(t *testing.T) {
	helpers.SetupTestDB(t)
	user1 := models.User{Name: "u-list-1", Email: "u-list-1@booking.test", Role: "driver"}
	user2 := models.User{Name: "u-list-2", Email: "u-list-2@booking.test", Role: "driver"}
	database.DB.Create(&user1)
	database.DB.Create(&user2)
	fleet := models.Fleet{ID: "f-list", FleetManagerID: user1.ID, Name: "flist"}
	database.DB.Create(&fleet)
	vehicle1 := models.Vehicle{FleetID: "f-list", LicensePlate: "L1", CurrentSoc: 50}
	vehicle2 := models.Vehicle{FleetID: "f-list", LicensePlate: "L2", CurrentSoc: 60}
	database.DB.Create(&vehicle1)
	database.DB.Create(&vehicle2)
	database.DB.Create(&models.EVSE{ID: "ev-list", LocationID: "loclist"})
	database.DB.Create(&models.Connector{ID: "c-list", EVSEID: "ev-list", ConnectorType: "CCS"})

	// Two bookings for different users and statuses.
	database.DB.Create(&models.Booking{
		ID: "b-list-1", UserID: user1.ID, VehicleID: vehicle1.ID, ConnectorID: "c-list",
		Status: "pending",
	})
	database.DB.Create(&models.Booking{
		ID: "b-list-2", UserID: user2.ID, VehicleID: vehicle2.ID, ConnectorID: "c-list",
		Status: "completed",
	})

	q := map[string]string{
		"user_id":   strconv.FormatInt(user1.ID, 10),
		"status":    "pending",
		"page":      "1",
		"page_size": "10",
	}
	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/bookings", q)

	handlers.GetBookings(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var resp struct {
		Data       []handlers.BookingResponse `json:"data"`
		Pagination struct {
			Total int64 `json:"total"`
		} `json:"pagination"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("decode response: %v, body=%s", err, w.Body.String())
	}
	if resp.Pagination.Total != 1 {
		t.Fatalf("expected total=1 for filtered bookings, got %d", resp.Pagination.Total)
	}
	if len(resp.Data) != 1 || resp.Data[0].ID != "b-list-1" {
		t.Fatalf("expected exactly booking b-list-1 in response, got %+v", resp.Data)
	}
}

func TestDeleteBooking_ById(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-del", Email: "u-del@booking.test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-del", FleetManagerID: user.ID, Name: "fdel"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "f-del", LicensePlate: "LDEL", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.EVSE{ID: "ev-del", LocationID: "locdel"})
	database.DB.Create(&models.Connector{ID: "c-del", EVSEID: "ev-del", ConnectorType: "CCS"})
	booking := models.Booking{
		ID: "b-del", UserID: user.ID, VehicleID: vehicle.ID, ConnectorID: "c-del",
		BookingTime: time.Now().Add(2 * time.Hour), Status: "pending",
	}
	database.DB.Create(&booking)

	c, w := helpers.NewGinTestContext(http.MethodDelete, "/api/v1/bookings/b-del", nil)
	c.Params = gin.Params{{Key: "id", Value: "b-del"}}

	handlers.DeleteBooking(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestDeleteBooking_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)

	c, w := helpers.NewGinTestContext(http.MethodDelete, "/api/v1/bookings/nonexistent-booking", nil)
	c.Params = gin.Params{{Key: "id", Value: "nonexistent-booking"}}

	handlers.DeleteBooking(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}
