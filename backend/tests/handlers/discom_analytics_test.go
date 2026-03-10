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

func TestGetAllDiscomPowerGenerationRecords_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	// Seed a simple generation row to ensure query and grouping work
	src := models.EnergySource{ID: "ES-DISCO", Name: "Grid Mix", Category: "grid", IsActive: true}
	if err := database.DB.Create(&src).Error; err != nil {
		t.Fatalf("seed energy source: %v", err)
	}
	gen := models.DiscomPowerGeneration{
		EnergySourceID: src.ID,
		GenerationKw:   1000,
		TimeOfDay:      "peak",
	}
	if err := database.DB.Create(&gen).Error; err != nil {
		t.Fatalf("seed generation: %v", err)
	}

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/discoms/d1/power-generation-records", map[string]string{"page": "1"})
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}}

	handlers.GetAllDiscomPowerGenerationRecords(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetAllDiscomConsumptionRecords_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	src := models.EnergySource{ID: "ES-CONS", Name: "Grid", Category: "grid", IsActive: true}
	database.DB.Create(&src)
	loc := models.CPOLocation{Name: "Cons Station", City: "City", Country: "IN"}
	database.DB.Create(&loc)

	cons := models.CPOConsumption{
		CPOLocationID:  loc.ID,
		EnergySourceID: src.ID,
		NetConsumption: 500,
	}
	database.DB.Create(&cons)

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/discoms/d1/consumption-records", map[string]string{"page": "1"})
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}}

	handlers.GetAllDiscomConsumptionRecords(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetAllDiscomRevenueRecords_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	src := models.EnergySource{ID: "ES-REV", Name: "Grid", Category: "grid", IsActive: true}
	database.DB.Create(&src)
	gridLoc := models.GridLocation{ID: "GL-REV", Name: "Grid Rev"}
	database.DB.Create(&gridLoc)
	cpoLoc := models.CPOLocation{Name: "Rev Station", GridLocationID: gridLoc.ID, City: "City", Country: "IN"}
	database.DB.Create(&cpoLoc)

	// Minimal consumption with a tariff to drive revenue
	tariff := models.GridTariff{LocationID: gridLoc.ID, EnergySourceID: src.ID, BasePricePerKwh: 10}
	database.DB.Create(&tariff)
	cons := models.CPOConsumption{
		CPOLocationID:  cpoLoc.ID,
		EnergySourceID: src.ID,
		NetConsumption: 100,
	}
	database.DB.Create(&cons)

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/discoms/d1/revenue-records", map[string]string{"page": "1"})
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}}

	handlers.GetAllDiscomRevenueRecords(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetAllDiscomDemandForecasts_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	// Seed a CPO location with a grid id so computeStationForecast will be invoked
	loc := models.CPOLocation{Name: "Forecast Station", GridLocationID: "GL-FC", City: "City", Country: "IN", Latitude: 12.0, Longitude: 77.0}
	database.DB.Create(&loc)

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/discoms/d1/demand-forecast-points", map[string]string{"horizon_days": "7"})
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}}

	handlers.GetAllDiscomDemandForecasts(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetAllDiscomCredits_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	// Seed some transactions of the credited types
	database.DB.Create(&models.EnergyCreditTransaction{TransactionType: "energy_credit", CreditAmount: 10})
	database.DB.Create(&models.EnergyCreditTransaction{TransactionType: "battery_credit", CreditAmount: 5})

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/discoms/d1/credit", nil)
	c.Params = gin.Params{{Key: "discom_id", Value: "d1"}}

	handlers.GetAllDiscomCredits(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestEnergyCreditAccountsHandlers_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "ec-user", Email: "ec-user@test.com", Role: "driver"}
	database.DB.Create(&user)
	acc := models.EnergyCreditAccount{UserID: user.ID, CurrentBalance: 42}
	database.DB.Create(&acc)

	// List
	cList, wList := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/energy-credit-accounts", map[string]string{"page": "1"})
	handlers.GetEnergyCreditAccounts(cList)
	if wList.Code != http.StatusOK {
		t.Fatalf("expected 200 for list, got %d body=%s", wList.Code, wList.Body.String())
	}

	// Get by id
	cGet, wGet := helpers.NewGinTestContext(http.MethodGet, "/api/v1/energy-credit-accounts/id", nil)
	cGet.Params = gin.Params{{Key: "id", Value: acc.ID}}
	handlers.GetEnergyCreditAccount(cGet)
	if wGet.Code != http.StatusOK {
		t.Fatalf("expected 200 for get, got %d body=%s", wGet.Code, wGet.Body.String())
	}
}

func TestCpoAnalyticsEndpoints_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	cDash, wDash := helpers.NewGinTestContext(http.MethodGet, "/api/v1/cpo/dashboard-analytics", nil)
	handlers.GetCpoDashboardAnalytics(cDash)
	if wDash.Code != http.StatusOK {
		t.Fatalf("expected 200 for dashboard analytics, got %d body=%s", wDash.Code, wDash.Body.String())
	}

	cPerf, wPerf := helpers.NewGinTestContext(http.MethodGet, "/api/v1/cpo/performance-analytics", nil)
	handlers.GetCpoPerformanceAnalytics(cPerf)
	if wPerf.Code != http.StatusOK {
		t.Fatalf("expected 200 for performance analytics, got %d body=%s", wPerf.Code, wPerf.Body.String())
	}

	cRev, wRev := helpers.NewGinTestContext(http.MethodGet, "/api/v1/cpo/revenue-analytics", nil)
	handlers.GetCpoRevenueAnalytics(cRev)
	if wRev.Code != http.StatusOK {
		t.Fatalf("expected 200 for revenue analytics, got %d body=%s", wRev.Code, wRev.Body.String())
	}

	cPricing, wPricing := helpers.NewGinTestContext(http.MethodGet, "/api/v1/cpo/pricing-base", nil)
	handlers.GetCpoPricingBase(cPricing)
	if wPricing.Code != http.StatusOK {
		t.Fatalf("expected 200 for pricing base, got %d body=%s", wPricing.Code, wPricing.Body.String())
	}
}

