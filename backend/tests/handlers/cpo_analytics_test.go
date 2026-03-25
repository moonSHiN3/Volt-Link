package handlers_test

import (
        "encoding/json"
        "net/http"
        "testing"

        "voltlink-backend/handlers"
        "voltlink-backend/tests/helpers"
)

func TestGetCpoBookingsAnalytics_Success(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/cpo/bookings-analytics", nil)

        handlers.GetCpoBookingsAnalytics(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }

        var resp map[string]interface{}
        if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
                t.Fatalf("failed to unmarshal response: %v", err)
        }

        data, ok := resp["data"].(map[string]interface{})
        if !ok {
                t.Fatalf("expected data key in response")
        }

        if _, exists := data["totalBookings"]; !exists {
                t.Fatal("expected totalBookings in data")
        }
        if _, exists := data["trafficData"]; !exists {
                t.Fatal("expected trafficData in data")
        }
        if _, exists := data["demandForecast"]; !exists {
                t.Fatal("expected demandForecast in data")
        }

        traffic := data["trafficData"].([]interface{})
        if len(traffic) == 0 {
                t.Fatal("expected non-empty trafficData")
        }

        forecast := data["demandForecast"].([]interface{})
        if len(forecast) != 7 {
                t.Fatalf("expected 7 forecast days, got %d", len(forecast))
        }
}

func TestGetCpoDashboardAnalytics_Success(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/cpo/dashboard-analytics", nil)

        handlers.GetCpoDashboardAnalytics(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetCpoPerformanceAnalytics_Success(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/cpo/performance-analytics", nil)

        handlers.GetCpoPerformanceAnalytics(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetCpoRevenueAnalytics_Success(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/cpo/revenue-analytics", nil)

        handlers.GetCpoRevenueAnalytics(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetCpoPricingBase_Success(t *testing.T) {
        helpers.SetupTestDB(t)

        c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/cpo/pricing-base", nil)

        handlers.GetCpoPricingBase(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }

        var resp map[string]interface{}
        if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
                t.Fatalf("failed to unmarshal response: %v", err)
        }

        if _, exists := resp["data"]; !exists {
                t.Fatal("expected 'data' key in pricing response")
        }
}
