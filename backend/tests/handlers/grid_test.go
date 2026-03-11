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

func TestUpdateGridLocation_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)

	body := []byte(`{"name": "Updated Name"}`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/discoms/d1/grid-locations/missing", body)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}, {Key: "id", Value: "missing"}}

	handlers.UpdateGridLocation(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateGridLocation_BadRequest(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "discom-upd-bad", Email: "discom-upd-bad@test.com", Role: "DISCOM_MGR"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}
	loc := models.GridLocation{ID: "gl-upd-bad", DiscomManagerUserID: user.ID, Name: "Old Name"}
	if err := database.DB.Create(&loc).Error; err != nil {
		t.Fatalf("failed to create grid location: %v", err)
	}

	body := []byte(`{invalid json`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/discoms/d1/grid-locations/gl-upd-bad", body)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}, {Key: "id", Value: "gl-upd-bad"}}

	handlers.UpdateGridLocation(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateGridLocation_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "discom-upd", Email: "discom-upd@test.com", Role: "DISCOM_MGR"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}
	loc := models.GridLocation{ID: "gl-upd", DiscomManagerUserID: user.ID, Name: "Old Name", Country: "IN"}
	if err := database.DB.Create(&loc).Error; err != nil {
		t.Fatalf("failed to create grid location: %v", err)
	}

	body := []byte(`{"name": "New Name", "country": "US", "manager": {"name": "discom-upd", "email": "discom-upd@test.com", "role": "DISCOM_MGR"}}`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/discoms/d1/grid-locations/gl-upd", body)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}, {Key: "id", Value: "gl-upd"}}

	handlers.UpdateGridLocation(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestDeleteGridLocation_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "discom-del", Email: "discom-del@test.com", Role: "DISCOM_MGR"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}
	loc := models.GridLocation{ID: "gl-del", DiscomManagerUserID: user.ID, Name: "To Delete"}
	if err := database.DB.Create(&loc).Error; err != nil {
		t.Fatalf("failed to create grid location: %v", err)
	}

	c, w := helpers.NewGinTestContext(http.MethodDelete, "/api/v1/discoms/d1/grid-locations/gl-del", nil)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}, {Key: "id", Value: "gl-del"}}

	handlers.DeleteGridLocation(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetGridTariffs_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "discom-tariff", Email: "discom-tariff@test.com", Role: "DISCOM_MGR"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}
	loc := models.GridLocation{ID: "gl-t1", DiscomManagerUserID: user.ID, Name: "Loc Tariff"}
	if err := database.DB.Create(&loc).Error; err != nil {
		t.Fatalf("failed to create grid location: %v", err)
	}

	tariff := models.GridTariff{
		ID:              "tariff-1",
		LocationID:      "gl-t1",
		BasePricePerKwh: 5.0,
		Currency:        "INR",
	}
	if err := database.DB.Create(&tariff).Error; err != nil {
		t.Fatalf("failed to create grid tariff: %v", err)
	}

	c, w := helpers.NewGinTestContextWithQuery(
		http.MethodGet,
		"/api/v1/discoms/d1/grid-tariffs",
		map[string]string{"page": "1"},
	)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}}

	handlers.GetGridTariffs(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetGridTariffs_WithLocationFilter(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "discom-tariff-f", Email: "discom-tariff-f@test.com", Role: "DISCOM_MGR"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}
	loc := models.GridLocation{ID: "gl-t2", DiscomManagerUserID: user.ID, Name: "Loc Tariff 2"}
	if err := database.DB.Create(&loc).Error; err != nil {
		t.Fatalf("failed to create grid location: %v", err)
	}

	tariffs := []models.GridTariff{
		{ID: "tariff-2a", LocationID: "gl-t2", BasePricePerKwh: 4.0, Currency: "INR"},
		{ID: "tariff-2b", LocationID: "gl-t2", BasePricePerKwh: 6.0, Currency: "INR"},
	}
	if err := database.DB.Create(&tariffs).Error; err != nil {
		t.Fatalf("failed to create grid tariffs: %v", err)
	}

	c, w := helpers.NewGinTestContextWithQuery(
		http.MethodGet,
		"/api/v1/discoms/d1/grid-tariffs",
		map[string]string{"page": "1", "location_id": "gl-t2"},
	)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}}

	handlers.GetGridTariffs(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetGridTariff_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/discoms/d1/grid-tariffs/missing", nil)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}, {Key: "id", Value: "missing"}}

	handlers.GetGridTariff(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetGridTariff_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "discom-tariff-get", Email: "discom-tariff-get@test.com", Role: "DISCOM_MGR"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}
	loc := models.GridLocation{ID: "gl-t3", DiscomManagerUserID: user.ID, Name: "Loc Tariff 3"}
	if err := database.DB.Create(&loc).Error; err != nil {
		t.Fatalf("failed to create grid location: %v", err)
	}

	tariff := models.GridTariff{
		ID:              "tariff-3",
		LocationID:      "gl-t3",
		BasePricePerKwh: 7.0,
		Currency:        "INR",
	}
	if err := database.DB.Create(&tariff).Error; err != nil {
		t.Fatalf("failed to create grid tariff: %v", err)
	}

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/discoms/d1/grid-tariffs/tariff-3", nil)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}, {Key: "id", Value: "tariff-3"}}

	handlers.GetGridTariff(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCreateGridTariff_BadRequest(t *testing.T) {
	helpers.SetupTestDB(t)

	body := []byte(`{invalid json`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/discoms/d1/grid-tariffs", body)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}}

	handlers.CreateGridTariff(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCreateGridTariff_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "discom-tariff-create", Email: "discom-tariff-create@test.com", Role: "DISCOM_MGR"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}
	loc := models.GridLocation{ID: "gl-t4", DiscomManagerUserID: user.ID, Name: "Loc Tariff 4"}
	if err := database.DB.Create(&loc).Error; err != nil {
		t.Fatalf("failed to create grid location: %v", err)
	}

	body := []byte(`{
		"id": "tariff-4",
		"location_id": "gl-t4",
		"base_price_per_kwh": 8.0,
		"currency": "INR"
	}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/discoms/d1/grid-tariffs", body)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}}

	handlers.CreateGridTariff(c)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateGridTariff_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)

	body := []byte(`{"currency": "USD"}`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/discoms/d1/grid-tariffs/missing", body)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}, {Key: "id", Value: "missing"}}

	handlers.UpdateGridTariff(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateGridTariff_BadRequest(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "discom-tariff-upd-bad", Email: "discom-tariff-upd-bad@test.com", Role: "DISCOM_MGR"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}
	loc := models.GridLocation{ID: "gl-t5", DiscomManagerUserID: user.ID, Name: "Loc Tariff 5"}
	if err := database.DB.Create(&loc).Error; err != nil {
		t.Fatalf("failed to create grid location: %v", err)
	}
	tariff := models.GridTariff{
		ID:              "tariff-5",
		LocationID:      "gl-t5",
		BasePricePerKwh: 9.0,
		Currency:        "INR",
	}
	if err := database.DB.Create(&tariff).Error; err != nil {
		t.Fatalf("failed to create grid tariff: %v", err)
	}

	body := []byte(`{invalid json`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/discoms/d1/grid-tariffs/tariff-5", body)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}, {Key: "id", Value: "tariff-5"}}

	handlers.UpdateGridTariff(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateGridTariff_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "discom-tariff-upd", Email: "discom-tariff-upd@test.com", Role: "DISCOM_MGR"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}
	loc := models.GridLocation{ID: "gl-t6", DiscomManagerUserID: user.ID, Name: "Loc Tariff 6"}
	if err := database.DB.Create(&loc).Error; err != nil {
		t.Fatalf("failed to create grid location: %v", err)
	}
	tariff := models.GridTariff{
		ID:              "tariff-6",
		LocationID:      "gl-t6",
		BasePricePerKwh: 9.5,
		Currency:        "INR",
	}
	if err := database.DB.Create(&tariff).Error; err != nil {
		t.Fatalf("failed to create grid tariff: %v", err)
	}

	body := []byte(`{"currency": "USD"}`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/discoms/d1/grid-tariffs/tariff-6", body)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}, {Key: "id", Value: "tariff-6"}}

	handlers.UpdateGridTariff(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestDeleteGridTariff_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "discom-tariff-del", Email: "discom-tariff-del@test.com", Role: "DISCOM_MGR"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}
	loc := models.GridLocation{ID: "gl-t7", DiscomManagerUserID: user.ID, Name: "Loc Tariff 7"}
	if err := database.DB.Create(&loc).Error; err != nil {
		t.Fatalf("failed to create grid location: %v", err)
	}
	tariff := models.GridTariff{
		ID:              "tariff-7",
		LocationID:      "gl-t7",
		BasePricePerKwh: 10.0,
		Currency:        "INR",
	}
	if err := database.DB.Create(&tariff).Error; err != nil {
		t.Fatalf("failed to create grid tariff: %v", err)
	}

	c, w := helpers.NewGinTestContext(http.MethodDelete, "/api/v1/discoms/d1/grid-tariffs/tariff-7", nil)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}, {Key: "id", Value: "tariff-7"}}

	handlers.DeleteGridTariff(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetGridPricingChangeLogs_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "discom-logs", Email: "discom-logs@test.com", Role: "DISCOM_MGR"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}

	tariff := models.GridTariff{
		ID:              "tariff-logs",
		LocationID:      "loc-logs",
		BasePricePerKwh: 5.5,
		Currency:        "INR",
	}
	if err := database.DB.Create(&tariff).Error; err != nil {
		t.Fatalf("failed to create grid tariff: %v", err)
	}

	logs := []models.GridPricingChangeLog{
		{
			TariffID:        "tariff-logs",
			ChangedByUserID: user.ID,
			ChangeType:      "update",
			OldPrice:        5.0,
			NewPrice:        5.5,
		},
		{
			TariffID:        "tariff-logs",
			ChangedByUserID: user.ID,
			ChangeType:      "update",
			OldPrice:        5.5,
			NewPrice:        6.0,
		},
	}
	if err := database.DB.Create(&logs).Error; err != nil {
		t.Fatalf("failed to create change logs: %v", err)
	}

	c, w := helpers.NewGinTestContextWithQuery(
		http.MethodGet,
		"/api/v1/discoms/d1/grid-pricing-change-logs",
		map[string]string{"page": "1"},
	)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}}

	handlers.GetGridPricingChangeLogs(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetGridPricingChangeLogs_WithTariffFilter(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "discom-logs-f", Email: "discom-logs-f@test.com", Role: "DISCOM_MGR"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}

	tariff := models.GridTariff{
		ID:              "tariff-logs-f",
		LocationID:      "loc-logs-f",
		BasePricePerKwh: 6.5,
		Currency:        "INR",
	}
	if err := database.DB.Create(&tariff).Error; err != nil {
		t.Fatalf("failed to create grid tariff: %v", err)
	}

	logs := []models.GridPricingChangeLog{
		{
			TariffID:        "tariff-logs-f",
			ChangedByUserID: user.ID,
			ChangeType:      "update",
			OldPrice:        6.0,
			NewPrice:        6.5,
		},
	}
	if err := database.DB.Create(&logs).Error; err != nil {
		t.Fatalf("failed to create change logs: %v", err)
	}

	c, w := helpers.NewGinTestContextWithQuery(
		http.MethodGet,
		"/api/v1/discoms/d1/grid-pricing-change-logs",
		map[string]string{"page": "1", "tariff_id": "tariff-logs-f"},
	)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}}

	handlers.GetGridPricingChangeLogs(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetGridLocations_WithData(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "discom-list", Email: "discom-list@test.com", Role: "DISCOM_MGR"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}

	loc1 := models.GridLocation{ID: "gl-list-1", DiscomManagerUserID: user.ID, Name: "Location 1"}
	loc2 := models.GridLocation{ID: "gl-list-2", DiscomManagerUserID: user.ID, Name: "Location 2"}
	database.DB.Create(&loc1)
	database.DB.Create(&loc2)

	c, w := helpers.NewGinTestContextWithQuery(
		http.MethodGet,
		"/api/v1/discoms/d1/grid-locations",
		map[string]string{"page": "1", "page_size": "20"},
	)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}}

	handlers.GetGridLocations(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetGridLocation_ById(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "discom-get", Email: "discom-get@test.com", Role: "DISCOM_MGR"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}

	loc := models.GridLocation{ID: "gl-get", DiscomManagerUserID: user.ID, Name: "Get Location", Country: "IN"}
	if err := database.DB.Create(&loc).Error; err != nil {
		t.Fatalf("failed to create grid location: %v", err)
	}

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/discoms/d1/grid-locations/gl-get", nil)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}, {Key: "id", Value: "gl-get"}}

	handlers.GetGridLocation(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetGridLocation_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/discoms/d1/grid-locations/nonexistent", nil)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}, {Key: "id", Value: "nonexistent"}}

	handlers.GetGridLocation(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCreateGridLocation_NewLocation(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "discom-create", Email: "discom-create@test.com", Role: "DISCOM_MGR"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}

	body := []byte(`{"id": "gl-new", "name": "New Grid Location", "country": "IN", "discom_manager_user_id": ` + strconv.FormatInt(user.ID, 10) + `, "manager": {"name": "discom-create", "email": "discom-create@test.com", "role": "DISCOM_MGR"}}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/discoms/d1/grid-locations", body)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}}

	handlers.CreateGridLocation(c)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCreateGridLocation_BadRequest(t *testing.T) {
	helpers.SetupTestDB(t)

	body := []byte(`{invalid json`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/discoms/d1/grid-locations", body)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}}

	handlers.CreateGridLocation(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

