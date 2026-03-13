package handlers_test

import (
	"encoding/json"
	"net/http"
	"strconv"
	"testing"

	"github.com/gin-gonic/gin"

	"voltlink-backend/database"
	"voltlink-backend/handlers"
	"voltlink-backend/models"
	"voltlink-backend/tests/helpers"
)

func seedStationForFeedback(t *testing.T) *models.CPOLocation {
	t.Helper()
	user := models.User{Name: "cpo-fb", Email: "cpo-fb@test.com", Role: "CPO_MGR"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("seed user: %v", err)
	}
	loc := models.CPOLocation{
		Name:       "Feedback Station",
		City:       "City",
		Country:    "IN",
		Latitude:   12.0,
		Longitude:  77.0,
		OperatorID: "OP-1",
	}
	if err := database.DB.Create(&loc).Error; err != nil {
		t.Fatalf("seed station: %v", err)
	}
	return &loc
}

func TestGetAllStationRatings_EmptyAggregates(t *testing.T) {
	helpers.SetupTestDB(t)
	loc := seedStationForFeedback(t)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/charging-stations/1/ratings", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(loc.ID, 10)}}

	handlers.GetAllStationRatings(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var resp struct {
		StationID   int64   `json:"station_id"`
		AvgRating   float64 `json:"avg_rating"`
		RatingCount int     `json:"rating_count"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("decode response: %v body=%s", err, w.Body.String())
	}
	if resp.StationID != loc.ID {
		t.Fatalf("expected station_id %d, got %d", loc.ID, resp.StationID)
	}
	if resp.RatingCount != 0 || resp.AvgRating != 0 {
		t.Fatalf("expected no ratings and avg 0, got count=%d avg=%f", resp.RatingCount, resp.AvgRating)
	}
}

func TestCreateStationRating_BadRequest(t *testing.T) {
	helpers.SetupTestDB(t)
	loc := seedStationForFeedback(t)

	// Missing user_id and rating
	body := []byte(`{"comment": "Incomplete"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/charging-stations/id/ratings", body)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(loc.ID, 10)}}

	handlers.CreateStationRating(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestReportStationIssue_AndGetStationIssues(t *testing.T) {
	helpers.SetupTestDB(t)
	loc := seedStationForFeedback(t)
	user := models.User{Name: "issue-user", Email: "issue-user@test.com", Role: "driver"}
	database.DB.Create(&user)

	body := []byte(`{"user_id": ` + strconv.FormatInt(user.ID, 10) + `, "issue_type": "not_working", "description": "charger down"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/charging-stations/id/issues", body)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(loc.ID, 10)}}

	handlers.ReportStationIssue(c)
	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201 for issue report, got %d body=%s", w.Code, w.Body.String())
	}

	// Now fetch issues; default filter returns open + acknowledged
	c2, w2 := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/charging-stations/id/issues", map[string]string{"page": "1", "page_size": "10"})
	c2.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(loc.ID, 10)}}

	handlers.GetStationIssues(c2)
	if w2.Code != http.StatusOK {
		t.Fatalf("expected 200 for get issues, got %d body=%s", w2.Code, w2.Body.String())
	}
}

func TestGetStationSlots_InvalidDateFormat(t *testing.T) {
	helpers.SetupTestDB(t)
	loc := seedStationForFeedback(t)

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/charging-stations/id/slots", map[string]string{"date": "2026/01/01"})
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(loc.ID, 10)}}

	handlers.GetStationSlots(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for invalid date format, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetAllStationForecastPoints_Defaults(t *testing.T) {
	helpers.SetupTestDB(t)
	loc := seedStationForFeedback(t)

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/charging-stations/id/forecast-points", map[string]string{"page": "1"})
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(loc.ID, 10)}}

	handlers.GetAllStationForecastPoints(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}
