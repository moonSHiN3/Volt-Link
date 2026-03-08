package handlers

import (
	"bytes"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
)

// These tests are lightweight smoke tests to guard the unified booking API
// contracts. They operate at the handler level with a minimal Gin engine.

func setupTestRouter() *gin.Engine {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.POST("/api/v1/bookings", CreateBooking)
	r.PUT("/api/v1/bookings/:id", UpdateBooking)
	r.POST("/api/v1/bookings/:id/cancel", CancelBooking)
	return r
}

func TestCreateBooking_Validation(t *testing.T) {
	router := setupTestRouter()

	// Missing required fields should yield 400
	reqBody := []byte(`{"user_id": 1}`)
	req, _ := http.NewRequest(http.MethodPost, "/api/v1/bookings", bytes.NewBuffer(reqBody))
	req.Header.Set("Content-Type", "application/json")

	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected status 400, got %d, body=%s", w.Code, w.Body.String())
	}
}

func TestCreateBooking_MissingRequiredFields(t *testing.T) {
	router := setupTestRouter()
	tests := []struct {
		name string
		body string
	}{
		{"missing vehicle_id and others", `{"user_id": 1}`},
		{"missing connector_id", `{"user_id": 1, "vehicle_id": 1}`},
		{"missing booking_time", `{"user_id": 1, "vehicle_id": 1, "connector_id": "c1"}`},
		{"empty body", `{}`},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			req, _ := http.NewRequest(http.MethodPost, "/api/v1/bookings", bytes.NewBufferString(tt.body))
			req.Header.Set("Content-Type", "application/json")
			w := httptest.NewRecorder()
			router.ServeHTTP(w, req)
			if w.Code != http.StatusBadRequest {
				t.Fatalf("expected status 400, got %d, body=%s", w.Code, w.Body.String())
			}
		})
	}
}

func TestCreateBooking_UnknownFieldsRejected(t *testing.T) {
	router := setupTestRouter()
	// Valid required fields plus unknown field must be rejected with 400
	body := `{"user_id": 1, "vehicle_id": 1, "connector_id": "c1", "booking_time": "2025-06-01T10:00:00Z", "status": "completed"}`
	req, _ := http.NewRequest(http.MethodPost, "/api/v1/bookings", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected status 400 for unknown/extra field, got %d, body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateBooking_UnknownFieldsRejected(t *testing.T) {
	router := setupTestRouter()
	// Allowed fields plus unknown field must be rejected with 400 (body is validated before DB)
	body := `{"booking_time": "2025-06-01T10:00:00Z", "foo": "bar"}`
	req, _ := http.NewRequest(http.MethodPut, "/api/v1/bookings/some-id", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected status 400 for unknown field, got %d, body=%s", w.Code, w.Body.String())
	}
}

func TestCancelBooking_UnknownFieldsRejected(t *testing.T) {
	router := setupTestRouter()
	// Body with unknown field must be rejected with 400 (body is validated before DB)
	body := `{"reason": "changed mind", "extra": true}`
	req, _ := http.NewRequest(http.MethodPost, "/api/v1/bookings/some-id/cancel", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected status 400 for unknown field, got %d, body=%s", w.Code, w.Body.String())
	}
}

