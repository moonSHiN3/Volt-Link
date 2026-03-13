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

func TestCreateRecommendation_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "rec-user", Email: "rec-user@test.com", Role: "driver"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}

	body := []byte(`{
		"id": "rec-new",
		"user_id": ` + strconv.FormatInt(user.ID, 10) + `,
		"evse_id": "ev-rec",
		"reason_summary": "Charge now",
		"type": "charging",
		"status": "pending",
		"predicted_cost": 10.5,
		"predicted_kwh": 20.0,
		"predicted_wait_time": 5.0,
		"predicted_revenue_loss": 1.0,
		"user": {
			"name": "rec-user",
			"email": "rec-user@test.com",
			"role": "driver"
		}
	}`)

	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/recommendations", body)

	handlers.CreateRecommendation(c)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetRecommendation_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/recommendations/rec-missing", nil)
	c.Params = gin.Params{{Key: "id", Value: "rec-missing"}}

	handlers.GetRecommendation(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCreateRecommendation_BadRequest(t *testing.T) {
	helpers.SetupTestDB(t)

	body := []byte(`{invalid json`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/recommendations", body)

	handlers.CreateRecommendation(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateRecommendation_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)

	body := []byte(`{"reason_summary": "updated"}`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/recommendations/rec-missing", body)
	c.Params = gin.Params{{Key: "id", Value: "rec-missing"}}

	handlers.UpdateRecommendation(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateRecommendation_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "rec-upd", Email: "rec-upd@test.com", Role: "driver"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}

	rec := models.AIRecommendation{
		ID:            "rec-upd-1",
		UserID:        user.ID,
		EVSEID:        "ev-upd",
		ReasonSummary: "old",
		Type:          "charging",
		Status:        "pending",
	}
	if err := database.DB.Create(&rec).Error; err != nil {
		t.Fatalf("failed to create recommendation: %v", err)
	}

	body := []byte(`{
		"reason_summary": "updated summary",
		"user": {
			"name": "rec-upd",
			"email": "rec-upd@test.com",
			"role": "driver"
		}
	}`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/recommendations/rec-upd-1", body)
	c.Params = gin.Params{{Key: "id", Value: "rec-upd-1"}}

	handlers.UpdateRecommendation(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateRecommendation_BadRequest(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "rec-upd-bad", Email: "rec-upd-bad@test.com", Role: "driver"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}

	rec := models.AIRecommendation{
		ID:            "rec-upd-bad-1",
		UserID:        user.ID,
		EVSEID:        "ev-upd-bad",
		ReasonSummary: "old",
		Type:          "charging",
		Status:        "pending",
	}
	if err := database.DB.Create(&rec).Error; err != nil {
		t.Fatalf("failed to create recommendation: %v", err)
	}

	body := []byte(`{invalid json`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/recommendations/rec-upd-bad-1", body)
	c.Params = gin.Params{{Key: "id", Value: "rec-upd-bad-1"}}

	handlers.UpdateRecommendation(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestDeleteRecommendation_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "rec-del", Email: "rec-del@test.com", Role: "driver"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}

	rec := models.AIRecommendation{
		ID:            "rec-del-1",
		UserID:        user.ID,
		EVSEID:        "ev-del",
		ReasonSummary: "to be deleted",
		Type:          "charging",
		Status:        "pending",
	}
	if err := database.DB.Create(&rec).Error; err != nil {
		t.Fatalf("failed to create recommendation: %v", err)
	}

	c, w := helpers.NewGinTestContext(http.MethodDelete, "/api/v1/recommendations/rec-del-1", nil)
	c.Params = gin.Params{{Key: "id", Value: "rec-del-1"}}

	handlers.DeleteRecommendation(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetVehicleRecommendations_WithStatusFilter(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "vr-status", Email: "vr-status@test.com", Role: "driver"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}

	fleet := models.Fleet{ID: "f-vr-status", FleetManagerID: user.ID, Name: "VR Fleet Status"}
	if err := database.DB.Create(&fleet).Error; err != nil {
		t.Fatalf("failed to create fleet: %v", err)
	}

	vehicle := models.Vehicle{FleetID: "f-vr-status", LicensePlate: "VR-STATUS", CurrentSoc: 50}
	if err := database.DB.Create(&vehicle).Error; err != nil {
		t.Fatalf("failed to create vehicle: %v", err)
	}

	// Two recommendations with different statuses; filter should still work.
	recs := []models.AIRecommendation{
		{ID: "rec-status-1", UserID: user.ID, VehicleID: &vehicle.ID, EVSEID: "ev1", StationID: 1, ReasonSummary: "pending rec", Type: "charging", Status: "pending"},
		{ID: "rec-status-2", UserID: user.ID, VehicleID: &vehicle.ID, EVSEID: "ev2", StationID: 1, ReasonSummary: "accepted rec", Type: "charging", Status: "accepted"},
	}
	if err := database.DB.Create(&recs).Error; err != nil {
		t.Fatalf("failed to create recommendations: %v", err)
	}

	c, w := helpers.NewGinTestContextWithQuery(
		http.MethodGet,
		"/api/v1/vehicles/"+strconv.FormatUint(uint64(vehicle.ID), 10)+"/recommendations",
		map[string]string{"status": "pending", "page": "1"},
	)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatUint(uint64(vehicle.ID), 10)}}

	handlers.GetVehicleRecommendations(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}
