package handlers_test

import (
	"net/http"
	"testing"

	"github.com/gin-gonic/gin"

	"voltlink-backend/database"
	"voltlink-backend/handlers"
	"voltlink-backend/models"
	"voltlink-backend/tests/helpers"
)

func TestGetFleetActionRecommendations_AndCreate(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "fm-act", Email: "fm-act@test.com", Role: "admin"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-act", FleetManagerID: user.ID, Name: "Act Fleet"}
	database.DB.Create(&fleet)

	// Initially empty list
	cList, wList := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/fleets/f-act/action-recommendations", map[string]string{"page": "1"})
	cList.Params = gin.Params{{Key: "id", Value: fleet.ID}}
	handlers.GetFleetActionRecommendations(cList)
	if wList.Code != http.StatusOK {
		t.Fatalf("expected 200 for empty recommendations list, got %d body=%s", wList.Code, wList.Body.String())
	}

	// Create one recommendation
	body := []byte(`{"type": "critical-battery", "status": "open", "title": "Charge now", "description": "Battery critically low"}`)
	cCreate, wCreate := helpers.NewGinTestContext(http.MethodPost, "/api/v1/fleets/f-act/action-recommendations", body)
	cCreate.Params = gin.Params{{Key: "id", Value: fleet.ID}}
	handlers.CreateFleetActionRecommendation(cCreate)
	if wCreate.Code != http.StatusCreated {
		t.Fatalf("expected 201 for create recommendation, got %d body=%s", wCreate.Code, wCreate.Body.String())
	}

	// Fetch again, now with one item
	cList2, wList2 := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/fleets/f-act/action-recommendations", map[string]string{"page": "1"})
	cList2.Params = gin.Params{{Key: "id", Value: fleet.ID}}
	handlers.GetFleetActionRecommendations(cList2)
	if wList2.Code != http.StatusOK {
		t.Fatalf("expected 200 after create, got %d body=%s", wList2.Code, wList2.Body.String())
	}
}

