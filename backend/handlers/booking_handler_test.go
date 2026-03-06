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

