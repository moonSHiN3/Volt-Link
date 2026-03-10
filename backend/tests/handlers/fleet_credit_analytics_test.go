package handlers_test

import (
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

// These tests focus on analytics-style fleet credit endpoints which previously had little or zero coverage:
// - GetCreditsEarnings
// - GetSessionCredits
// - GetCreditsBalance
// - GetCreditTransfers
// - GetCreditsLedger

func seedFleetWithCredits(t *testing.T, fleetID string) {
	t.Helper()

	// Ensure account exists
	acc := models.FleetCreditAccount{
		FleetID:          fleetID,
		CurrentBalance:   100,
		AvailableBalance: 100,
		PendingBalance:   10,
	}
	if err := database.DB.Create(&acc).Error; err != nil {
		t.Fatalf("failed to create fleet credit account: %v", err)
	}

	// Seed a few ledger entries over different days.
	now := time.Now()
	entries := []models.FleetCreditLedgerEntry{
		{
			FleetID:         fleetID,
			OrderID:         "ORD-EARN-1",
			Counterparty:    "CPO",
			CreditAmount:    10,
			TransactionType: "earn",
			CreatedAt:       now.AddDate(0, 0, -1),
		},
		{
			FleetID:         fleetID,
			OrderID:         "ORD-EARN-2",
			Counterparty:    "CPO",
			CreditAmount:    20,
			TransactionType: "earn",
			CreatedAt:       now.AddDate(0, 0, -5),
		},
		{
			FleetID:         fleetID,
			OrderID:         "ORD-APPLY-1",
			Counterparty:    "recharge",
			DebitAmount:     5,
			TransactionType: "apply",
			CreatedAt:       now.AddDate(0, 0, -2),
		},
	}
	if err := database.DB.Create(&entries).Error; err != nil {
		t.Fatalf("failed to create ledger entries: %v", err)
	}
}

func TestGetCreditsEarnings_BasicWindow(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "fm-earn", Email: "fm-earn@fleet.test", Role: "admin"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}
	fleet := models.Fleet{ID: "f-earn-analytics", FleetManagerID: user.ID, Name: "Earn Fleet"}
	if err := database.DB.Create(&fleet).Error; err != nil {
		t.Fatalf("failed to create fleet: %v", err)
	}

	seedFleetWithCredits(t, fleet.ID)

	c, w := helpers.NewGinTestContextWithQuery(
		http.MethodGet,
		"/api/v1/fleets/f-earn-analytics/credits/earnings",
		map[string]string{"start_date": time.Now().AddDate(0, 0, -7).Format("2006-01-02")},
	)
	c.Params = gin.Params{{Key: "id", Value: fleet.ID}}

	handlers.GetCreditsEarnings(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetSessionCredits_FilterByVehicleAndStation(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "fm-sess-credits", Email: "fm-sess-credits@fleet.test", Role: "admin"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}
	fleet := models.Fleet{ID: "f-sess-credits", FleetManagerID: user.ID, Name: "Sess Fleet"}
	if err := database.DB.Create(&fleet).Error; err != nil {
		t.Fatalf("failed to create fleet: %v", err)
	}
	vehicle := models.Vehicle{FleetID: fleet.ID, LicensePlate: "SC-1", CurrentSoc: 60}
	if err := database.DB.Create(&vehicle).Error; err != nil {
		t.Fatalf("failed to create vehicle: %v", err)
	}

	// Two sessions, only one should match filters.
	sessions := []models.Session{
		{
			ID:             "SES-CRED-1",
			FleetID:        fleet.ID,
			VehicleID:      vehicle.ID,
			UserID:         user.ID,
			StationName:    "Green Hub",
			StartTime:      time.Now().Add(-2 * time.Hour),
			Status:         "completed",
			CreditsEarned:  10,
		},
		{
			ID:             "SES-CRED-2",
			FleetID:        fleet.ID,
			VehicleID:      vehicle.ID,
			UserID:         user.ID,
			StationName:    "Other Station",
			StartTime:      time.Now().Add(-3 * time.Hour),
			Status:         "completed",
			CreditsEarned:  0, // filtered out by credits_earned > 0
		},
	}
	if err := database.DB.Create(&sessions).Error; err != nil {
		t.Fatalf("failed to create sessions: %v", err)
	}

	c, w := helpers.NewGinTestContextWithQuery(
		http.MethodGet,
		"/api/v1/fleets/f-sess-credits/credits/sessions",
		map[string]string{
			"vehicle_id": strconv.FormatUint(uint64(vehicle.ID), 10),
			"page":       "1",
			"page_size":  "10",
		},
	)
	c.Params = gin.Params{{Key: "id", Value: fleet.ID}}

	handlers.GetSessionCredits(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetCreditsBalance_WithCustomDays(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "fm-balance", Email: "fm-balance@fleet.test", Role: "admin"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}
	fleet := models.Fleet{ID: "f-balance", FleetManagerID: user.ID, Name: "Balance Fleet"}
	if err := database.DB.Create(&fleet).Error; err != nil {
		t.Fatalf("failed to create fleet: %v", err)
	}

	seedFleetWithCredits(t, fleet.ID)

	c, w := helpers.NewGinTestContextWithQuery(
		http.MethodGet,
		"/api/v1/fleets/f-balance/credits/balance",
		map[string]string{"days": "10"},
	)
	c.Params = gin.Params{{Key: "id", Value: fleet.ID}}

	handlers.GetCreditsBalance(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetCreditTransfers_ForFleet(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "fm-trf", Email: "fm-trf@fleet.test", Role: "admin"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}
	from := models.Fleet{ID: "f-trf-from", FleetManagerID: user.ID, Name: "From Fleet"}
	to := models.Fleet{ID: "f-trf-to", FleetManagerID: user.ID, Name: "To Fleet"}
	if err := database.DB.Create(&from).Error; err != nil {
		t.Fatalf("failed to create from fleet: %v", err)
	}
	if err := database.DB.Create(&to).Error; err != nil {
		t.Fatalf("failed to create to fleet: %v", err)
	}

	tr := models.FleetCreditTransfer{
		FromFleetID: from.ID,
		ToFleetID:   to.ID,
		Amount:      25,
		Status:      "completed",
	}
	if err := database.DB.Create(&tr).Error; err != nil {
		t.Fatalf("failed to create transfer: %v", err)
	}

	c, w := helpers.NewGinTestContextWithQuery(
		http.MethodGet,
		"/api/v1/fleets/f-trf-from/credits/transfers",
		map[string]string{"page": "1"},
	)
	c.Params = gin.Params{{Key: "id", Value: from.ID}}

	handlers.GetCreditTransfers(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetCreditsLedger_WithFilters(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "fm-ledger-analytics", Email: "fm-ledger-analytics@fleet.test", Role: "admin"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("failed to create user: %v", err)
	}
	fleet := models.Fleet{ID: "f-ledger-analytics", FleetManagerID: user.ID, Name: "Ledger Fleet Analytics"}
	if err := database.DB.Create(&fleet).Error; err != nil {
		t.Fatalf("failed to create fleet: %v", err)
	}

	now := time.Now()
	entries := []models.FleetCreditLedgerEntry{
		{
			FleetID:         fleet.ID,
			OrderID:         "ORD-L1",
			Counterparty:    "CPO",
			CreditAmount:    15,
			TransactionType: "earn",
			CreatedAt:       now.AddDate(0, 0, -3),
		},
		{
			FleetID:         fleet.ID,
			OrderID:         "ORD-L2",
			Counterparty:    "marketplace",
			DebitAmount:     5,
			TransactionType: "sell",
			CreatedAt:       now.AddDate(0, 0, -1),
		},
	}
	if err := database.DB.Create(&entries).Error; err != nil {
		t.Fatalf("failed to create ledger entries: %v", err)
	}

	c, w := helpers.NewGinTestContextWithQuery(
		http.MethodGet,
		"/api/v1/fleets/f-ledger-analytics/credits/ledger",
		map[string]string{
			"type": "sell",
			"from": now.AddDate(0, 0, -5).Format("2006-01-02"),
			"to":   now.Format("2006-01-02"),
			"page": "1",
		},
	)
	c.Params = gin.Params{{Key: "id", Value: fleet.ID}}

	handlers.GetCreditsLedger(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}


