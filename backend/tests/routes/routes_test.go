package routes_test

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"voltlink-backend/tests/helpers"
	"voltlink-backend/routes"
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
