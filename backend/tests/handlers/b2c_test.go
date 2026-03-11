package handlers_test

import (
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

// --- Family Members Tests ---

func TestGetFamilyMembers_InvalidUserID(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/invalid/family", nil)
	c.Params = gin.Params{{Key: "id", Value: "invalid"}}

	handlers.GetFamilyMembers(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetFamilyMembers_WithData(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "family-user", Email: "family@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user)

	member := models.FamilyMember{UserID: user.ID, Name: "Child", Relation: "child"}
	database.DB.Create(&member)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/family", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.GetFamilyMembers(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var members []models.FamilyMember
	if err := json.Unmarshal(w.Body.Bytes(), &members); err != nil {
		t.Fatalf("failed to unmarshal response: %v", err)
	}
	if len(members) != 1 {
		t.Fatalf("expected 1 member, got %d", len(members))
	}
	if members[0].Name != "Child" {
		t.Fatalf("expected name 'Child', got '%s'", members[0].Name)
	}
}

func TestAddFamilyMember_InvalidUserID(t *testing.T) {
	helpers.SetupTestDB(t)
	body := []byte(`{"name": "Child", "relationship": "child"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/invalid/family", body)
	c.Params = gin.Params{{Key: "id", Value: "invalid"}}

	handlers.AddFamilyMember(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestAddFamilyMember_BadRequest(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "add-family-bad", Email: "add-family-bad@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user)

	body := []byte(`{invalid json`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/family", body)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.AddFamilyMember(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestAddFamilyMember_NewMember(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "add-family", Email: "add-family@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user)

	body := []byte(`{"name": "Spouse", "relation": "spouse", "user": {"name": "add-family", "email": "add-family@test.com", "role": "B2C_CUSTOMER"}}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/family", body)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.AddFamilyMember(c)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d body=%s", w.Code, w.Body.String())
	}

	var member models.FamilyMember
	if err := json.Unmarshal(w.Body.Bytes(), &member); err != nil {
		t.Fatalf("failed to unmarshal response: %v", err)
	}
	if member.Name != "Spouse" {
		t.Fatalf("expected name 'Spouse', got '%s'", member.Name)
	}
}

func TestDeleteFamilyMember_InvalidUserID(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContext(http.MethodDelete, "/api/v1/users/invalid/family/1", nil)
	c.Params = gin.Params{{Key: "id", Value: "invalid"}, {Key: "fid", Value: "1"}}

	handlers.DeleteFamilyMember(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestDeleteFamilyMember_InvalidFamilyMemberID(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "del-family-invalid", Email: "del-family-invalid@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user)

	c, w := helpers.NewGinTestContext(http.MethodDelete, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/family/invalid", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}, {Key: "fid", Value: "invalid"}}

	handlers.DeleteFamilyMember(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestDeleteFamilyMember_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "del-family", Email: "del-family@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user)

	member := models.FamilyMember{UserID: user.ID, Name: "ToDelete", Relation: "child"}
	database.DB.Create(&member)

	c, w := helpers.NewGinTestContext(http.MethodDelete, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/family/"+strconv.FormatUint(uint64(member.ID), 10), nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}, {Key: "fid", Value: strconv.FormatUint(uint64(member.ID), 10)}}

	handlers.DeleteFamilyMember(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

// --- Sustainability Score Tests ---

func TestGetSustainabilityScore_InvalidUserID(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/invalid/sustainability", nil)
	c.Params = gin.Params{{Key: "id", Value: "invalid"}}

	handlers.GetSustainabilityScore(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetSustainabilityScore_Missing(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "no-score", Email: "no-score@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/sustainability", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.GetSustainabilityScore(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetSustainabilityScore_WithData(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "has-score", Email: "has-score@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user)

	score := models.SustainabilityScore{
		UserID:            user.ID,
		GreenScore:        85.5,
		CarbonSavedKg:     120.0,
		RenewablePercent:  75.0,
		TotalSessionCount: 10,
	}
	database.DB.Create(&score)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/sustainability", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.GetSustainabilityScore(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var resp models.SustainabilityScore
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("failed to unmarshal response: %v", err)
	}
	if resp.GreenScore != 85.5 {
		t.Fatalf("expected green score 85.5, got %f", resp.GreenScore)
	}
}

func TestInitializeSustainabilityScore_InvalidUserID(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/invalid/sustainability", nil)
	c.Params = gin.Params{{Key: "id", Value: "invalid"}}

	handlers.InitializeSustainabilityScore(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestInitializeSustainabilityScore_MissingUser(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/99999/sustainability", nil)
	c.Params = gin.Params{{Key: "id", Value: "99999"}}

	handlers.InitializeSustainabilityScore(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestInitializeSustainabilityScore_Existing(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "existing-score", Email: "existing-score@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user)

	existingScore := models.SustainabilityScore{
		UserID:     user.ID,
		GreenScore: 50.0,
	}
	database.DB.Create(&existingScore)

	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/sustainability", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.InitializeSustainabilityScore(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for existing score, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestInitializeSustainabilityScore_NewScore(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "new-score", Email: "new-score@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user)

	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/sustainability", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.InitializeSustainabilityScore(c)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d body=%s", w.Code, w.Body.String())
	}

	var resp models.SustainabilityScore
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("failed to unmarshal response: %v", err)
	}
	if resp.GreenScore != 0 {
		t.Fatalf("expected initial green score 0, got %f", resp.GreenScore)
	}
}

func TestGetSustainabilityLeaderboard_WithUsers(t *testing.T) {
	helpers.SetupTestDB(t)

	user1 := models.User{Name: "leader1", Email: "leader1@test.com", Role: "B2C_CUSTOMER"}
	user2 := models.User{Name: "leader2", Email: "leader2@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user1)
	database.DB.Create(&user2)

	database.DB.Create(&models.SustainabilityScore{UserID: user1.ID, GreenScore: 90.0})
	database.DB.Create(&models.SustainabilityScore{UserID: user2.ID, GreenScore: 80.0})

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users/sustainability/leaderboard", map[string]string{})

	handlers.GetSustainabilityLeaderboard(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var entries []handlers.SustainabilityLeaderboardEntry
	if err := json.Unmarshal(w.Body.Bytes(), &entries); err != nil {
		t.Fatalf("failed to unmarshal response: %v", err)
	}
	if len(entries) != 2 {
		t.Fatalf("expected 2 entries, got %d", len(entries))
	}
	if entries[0].Rank != 1 || entries[0].GreenScore != 90.0 {
		t.Fatalf("expected first entry to be rank 1 with score 90, got rank %d score %f", entries[0].Rank, entries[0].GreenScore)
	}
}

func TestGetSustainabilityLeaderboard_LimitParam(t *testing.T) {
	helpers.SetupTestDB(t)

	for i := 1; i <= 5; i++ {
		user := models.User{Name: "limit-user-" + strconv.Itoa(i), Email: "limit" + strconv.Itoa(i) + "@test.com", Role: "B2C_CUSTOMER"}
		database.DB.Create(&user)
		database.DB.Create(&models.SustainabilityScore{UserID: user.ID, GreenScore: float64(100 - i*10)})
	}

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users/sustainability/leaderboard", map[string]string{"limit": "3"})

	handlers.GetSustainabilityLeaderboard(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var entries []handlers.SustainabilityLeaderboardEntry
	json.Unmarshal(w.Body.Bytes(), &entries)
	if len(entries) != 3 {
		t.Fatalf("expected 3 entries with limit=3, got %d", len(entries))
	}
}

// --- User Sessions Tests ---

func TestGetAllUserSessions_InvalidUserID(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/invalid/sessions", nil)
	c.Params = gin.Params{{Key: "id", Value: "invalid"}}

	handlers.GetAllUserSessions(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetAllUserSessions_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "session-user", Email: "session-user@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user)

	session := models.Session{
		ID:          "SES-USER-1",
		UserID:      user.ID,
		ConnectorID: "conn-1",
		Status:      "completed",
		StartTime:   time.Now().Add(-1 * time.Hour),
		StationName: "Test Station",
	}
	database.DB.Create(&session)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/sessions", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.GetAllUserSessions(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var sessions []handlers.SessionDetailResponse
	if err := json.Unmarshal(w.Body.Bytes(), &sessions); err != nil {
		t.Fatalf("failed to unmarshal response: %v", err)
	}
	if len(sessions) != 1 {
		t.Fatalf("expected 1 session, got %d", len(sessions))
	}
}

func TestGetAllUserSessions_WithStatusFilter(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "filter-session-user", Email: "filter-session@test.com", Role: "B2C_CUSTOMER"}
	database.DB.Create(&user)

	database.DB.Create(&models.Session{ID: "SES-ACTIVE", UserID: user.ID, ConnectorID: "conn-1", Status: "active", StartTime: time.Now()})
	database.DB.Create(&models.Session{ID: "SES-COMPLETED", UserID: user.ID, ConnectorID: "conn-2", Status: "completed", StartTime: time.Now()})

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/sessions", map[string]string{"status": "active"})
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.GetAllUserSessions(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var sessions []handlers.SessionDetailResponse
	json.Unmarshal(w.Body.Bytes(), &sessions)
	if len(sessions) != 1 {
		t.Fatalf("expected 1 active session, got %d", len(sessions))
	}
	if sessions[0].Status != "active" {
		t.Fatalf("expected status 'active', got '%s'", sessions[0].Status)
	}
}

// --- Live Rates Tests ---

func TestGetLiveRates_MissingLatLng(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/b2c/live-rates", map[string]string{})

	handlers.GetLiveRates(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetLiveRates_BadLatitude(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/b2c/live-rates", map[string]string{"lat": "invalid", "lng": "77.59"})

	handlers.GetLiveRates(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetLiveRates_BadLongitude(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/b2c/live-rates", map[string]string{"lat": "12.97", "lng": "invalid"})

	handlers.GetLiveRates(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetLiveRates_WithData(t *testing.T) {
	helpers.SetupTestDB(t)

	energySource := models.EnergySource{ID: "ES-LIVE", Name: "Solar", Category: "renewable"}
	database.DB.Create(&energySource)

	loc := models.CPOLocation{
		Name:       "Nearby Station",
		OperatorID: "OP1",
		Latitude:   12.97,
		Longitude:  77.59,
		City:       "Bangalore",
		Country:    "IN",
	}
	database.DB.Create(&loc)

	tariff := models.CPOTariff{
		ID:              "tariff-live",
		LocationID:      strconv.FormatInt(loc.ID, 10),
		BasePricePerKwh: 8.0,
		EnergySourceID:  energySource.ID,
	}
	database.DB.Create(&tariff)

	evse := models.EVSE{ID: "evse-live", LocationID: strconv.FormatInt(loc.ID, 10)}
	database.DB.Create(&evse)

	conn := models.Connector{ID: "conn-live", EVSEID: "evse-live", Status: "available", ConnectorType: "CCS"}
	database.DB.Create(&conn)

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/b2c/live-rates", map[string]string{"lat": "12.97", "lng": "77.59", "radius": "50"})

	handlers.GetLiveRates(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var rates []handlers.LiveRateResponse
	if err := json.Unmarshal(w.Body.Bytes(), &rates); err != nil {
		t.Fatalf("failed to unmarshal response: %v", err)
	}
	if len(rates) != 1 {
		t.Fatalf("expected 1 rate, got %d", len(rates))
	}
}

// --- Station Rates Tests ---

func TestGetStationRates_BadID(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/charging-stations/invalid/rates", nil)
	c.Params = gin.Params{{Key: "id", Value: "invalid"}}

	handlers.GetStationRates(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetStationRates_Missing(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/charging-stations/99999/rates", nil)
	c.Params = gin.Params{{Key: "id", Value: "99999"}}

	handlers.GetStationRates(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetStationRates_WithData(t *testing.T) {
	helpers.SetupTestDB(t)

	energySource := models.EnergySource{ID: "ES-RATE", Name: "Wind", Category: "renewable"}
	database.DB.Create(&energySource)

	loc := models.CPOLocation{
		Name:       "Rate Station",
		OperatorID: "OP2",
		Latitude:   13.0,
		Longitude:  77.6,
	}
	database.DB.Create(&loc)

	tariff := models.CPOTariff{
		ID:              "tariff-rate",
		LocationID:      strconv.FormatInt(loc.ID, 10),
		BasePricePerKwh: 12.0,
		EnergySourceID:  energySource.ID,
	}
	database.DB.Create(&tariff)

	evse := models.EVSE{ID: "evse-rate", LocationID: strconv.FormatInt(loc.ID, 10)}
	database.DB.Create(&evse)

	conn := models.Connector{ID: "conn-rate", EVSEID: "evse-rate", Status: "available", ConnectorType: "Type2"}
	database.DB.Create(&conn)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/charging-stations/"+strconv.FormatInt(loc.ID, 10)+"/rates", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(loc.ID, 10)}}

	handlers.GetStationRates(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var rate handlers.LiveRateResponse
	if err := json.Unmarshal(w.Body.Bytes(), &rate); err != nil {
		t.Fatalf("failed to unmarshal response: %v", err)
	}
	if rate.StationName != "Rate Station" {
		t.Fatalf("expected station name 'Rate Station', got '%s'", rate.StationName)
	}
	if rate.PricePerKwh != 12.0 {
		t.Fatalf("expected price 12.0, got %f", rate.PricePerKwh)
	}
	if rate.GridWindow != "peak" {
		t.Fatalf("expected grid_window 'peak' for price > 10, got '%s'", rate.GridWindow)
	}
}
