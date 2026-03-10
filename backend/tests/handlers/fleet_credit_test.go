package handlers_test

import (
	"bytes"
	"encoding/csv"
	"encoding/json"
	"io"
	"net/http"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"

	"voltlink-backend/database"
	"voltlink-backend/handlers"
	"voltlink-backend/models"
	"voltlink-backend/tests/helpers"
)

func TestFleetCreditsTransfer_InsufficientBalance(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "fm-low", Email: "fm-low@fleet.test", Role: "admin"}
	database.DB.Create(&user)
	fromFleet := models.Fleet{ID: "f-low", FleetManagerID: user.ID, Name: "From Fleet"}
	toFleet := models.Fleet{ID: "f-target", FleetManagerID: user.ID, Name: "To Fleet"}
	database.DB.Create(&fromFleet)
	database.DB.Create(&toFleet)

	// Create account with very small available balance
	database.DB.Create(&models.FleetCreditAccount{
		FleetID:          fromFleet.ID,
		CurrentBalance:   5,
		AvailableBalance: 5,
	})

	body := []byte(`{"to_fleet_id": "f-target", "amount": 50, "description": "too much"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/fleets/f-low/credits/transfer", body)
	c.Params = gin.Params{{Key: "id", Value: "f-low"}}

	handlers.FleetCreditsTransfer(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for insufficient available balance, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestFleetCreditsTransfer_CannotTransferToSameFleet(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "fm-same", Email: "fm-same@fleet.test", Role: "admin"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-same", FleetManagerID: user.ID, Name: "One Fleet"}
	database.DB.Create(&fleet)

	body := []byte(`{"to_fleet_id": "f-same", "amount": 10}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/fleets/f-same/credits/transfer", body)
	c.Params = gin.Params{{Key: "id", Value: "f-same"}}

	handlers.FleetCreditsTransfer(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 when transferring to same fleet, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetAllFleetCreditBalances_EmptyFleetList(t *testing.T) {
	helpers.SetupTestDB(t)

	// No fleets seeded at all; handler should still return 200 with an empty array.
	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/credits/fleet-balances", nil)

	handlers.GetAllFleetCreditBalances(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for empty fleet balances, got %d body=%s", w.Code, w.Body.String())
	}
	var resp []handlers.FleetBalanceRow
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("decode response: %v body=%s", err, w.Body.String())
	}
	if len(resp) != 0 {
		t.Fatalf("expected no fleet balance rows, got %d", len(resp))
	}
}

func TestGetCreditsEarnings_WithCustomDateRange(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "fm-earn", Email: "fm-earn@fleet.test", Role: "admin"}
	if err := database.DB.Create(&user).Error; err != nil {
		t.Fatalf("create user: %v", err)
	}
	fleet := models.Fleet{ID: "f-earn", FleetManagerID: user.ID, Name: "Earn Fleet"}
	if err := database.DB.Create(&fleet).Error; err != nil {
		t.Fatalf("create fleet: %v", err)
	}

	// Seed earn entries on three consecutive days
	base := time.Date(2026, 1, 10, 12, 0, 0, 0, time.UTC)
	rows := []models.FleetCreditLedgerEntry{
		{FleetID: fleet.ID, TransactionType: "earn", CreditAmount: 10, CreatedAt: base.AddDate(0, 0, -2)},
		{FleetID: fleet.ID, TransactionType: "earn", CreditAmount: 20, CreatedAt: base.AddDate(0, 0, -1)},
		{FleetID: fleet.ID, TransactionType: "earn", CreditAmount: 30, CreatedAt: base},
	}
	if err := database.DB.Create(&rows).Error; err != nil {
		t.Fatalf("create earn rows: %v", err)
	}

	c, w := helpers.NewGinTestContextWithQuery(
		http.MethodGet,
		"/api/v1/fleets/f-earn/credits/earnings",
		map[string]string{
			"start_date": base.AddDate(0, 0, -2).Format("2006-01-02"),
			"end_date":   base.Format("2006-01-02"),
		},
	)
	c.Params = gin.Params{{Key: "id", Value: "f-earn"}}

	handlers.GetCreditsEarnings(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for earnings, got %d body=%s", w.Code, w.Body.String())
	}

	var resp struct {
		TotalEarned float64 `json:"total_earned"`
		Series      []struct {
			Date   string  `json:"date"`
			Amount float64 `json:"amount"`
		} `json:"series"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("decode response: %v body=%s", err, w.Body.String())
	}
	if resp.TotalEarned < 60 || resp.TotalEarned > 60.01 {
		t.Fatalf("expected total_earned ~60, got %f", resp.TotalEarned)
	}
	if len(resp.Series) == 0 {
		t.Fatalf("expected non-empty series")
	}
}

func TestFleetCreditsSell_InsufficientBalance(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "fm-sell-low", Email: "fm-sell-low@fleet.test", Role: "admin"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-sell-low", FleetManagerID: user.ID, Name: "Sell Fleet"}
	database.DB.Create(&fleet)
	database.DB.Create(&models.FleetCreditAccount{
		FleetID:          fleet.ID,
		CurrentBalance:   5,
		AvailableBalance: 5,
	})

	body := []byte(`{"amount": 20, "description": "try sell"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/fleets/f-sell-low/credits/sell", body)
	c.Params = gin.Params{{Key: "id", Value: "f-sell-low"}}

	handlers.FleetCreditsSell(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for insufficient balance, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestFleetCreditsSell_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "fm-sell-ok", Email: "fm-sell-ok@fleet.test", Role: "admin"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-sell-ok", FleetManagerID: user.ID, Name: "Sell Fleet OK"}
	database.DB.Create(&fleet)
	database.DB.Create(&models.FleetCreditAccount{
		FleetID:          fleet.ID,
		CurrentBalance:   100,
		AvailableBalance: 100,
	})

	body := []byte(`{"amount": 10, "description": "sell some"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/fleets/f-sell-ok/credits/sell", body)
	c.Params = gin.Params{{Key: "id", Value: "f-sell-ok"}}

	handlers.FleetCreditsSell(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for successful sell, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetCreditsMarketRate_ReturnsDefault(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/fleets/f-rate/credits/market-rate", nil)
	c.Params = gin.Params{{Key: "id", Value: "f-rate"}}

	handlers.GetCreditsMarketRate(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
	if !bytes.Contains(w.Body.Bytes(), []byte(`"rate_per_credit"`)) {
		t.Fatalf("expected rate_per_credit in body=%s", w.Body.String())
	}
}

func TestExportLedgerCSV_BasicShape(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "fm-ledger-csv", Email: "fm-ledger-csv@fleet.test", Role: "admin"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-ledger-csv", FleetManagerID: user.ID, Name: "Ledger Fleet"}
	database.DB.Create(&fleet)

	// Seed a simple ledger entry so CSV has at least header + one row.
	acc := models.FleetCreditAccount{
		FleetID:          fleet.ID,
		CurrentBalance:   10,
		AvailableBalance: 10,
	}
	database.DB.Create(&acc)
	entry := models.FleetCreditLedgerEntry{
		FleetID:      fleet.ID,
		OrderID:      "ORD-1",
		Counterparty: "marketplace",
		CreditAmount: 10,
	}
	database.DB.Create(&entry)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/fleets/f-ledger-csv/credits/ledger/export", nil)
	c.Params = gin.Params{{Key: "id", Value: "f-ledger-csv"}}

	handlers.ExportLedgerCSV(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for CSV export, got %d body=%s", w.Code, w.Body.String())
	}
	if ct := w.Header().Get("Content-Type"); !strings.Contains(ct, "text/csv") {
		t.Fatalf("expected text/csv content type, got %q", ct)
	}

	r := csv.NewReader(bytes.NewReader(w.Body.Bytes()))
	rows := 0
	for {
		_, err := r.Read()
		if err == io.EOF {
			break
		}
		if err != nil {
			t.Fatalf("failed to parse CSV: %v", err)
		}
		rows++
	}
	if rows < 2 {
		t.Fatalf("expected at least header + 1 data row, got %d", rows)
	}
}

func TestApplyCredits_InsufficientBalance(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "fm-apply-low", Email: "fm-apply-low@fleet.test", Role: "admin"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-apply-low", FleetManagerID: user.ID, Name: "Apply Low Fleet"}
	database.DB.Create(&fleet)
	database.DB.Create(&models.FleetCreditAccount{
		FleetID:          fleet.ID,
		CurrentBalance:   10,
		AvailableBalance: 5,
	})

	body := []byte(`{"amount": 20, "session_id": "S-LOW", "recharge_ref": "R-1", "business_rule": "test"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/fleets/f-apply-low/credits/apply", body)
	c.Params = gin.Params{{Key: "id", Value: "f-apply-low"}}

	handlers.ApplyCredits(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for insufficient balance, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestApplyCredits_Success(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "fm-apply-ok", Email: "fm-apply-ok@fleet.test", Role: "admin"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "f-apply-ok", FleetManagerID: user.ID, Name: "Apply OK Fleet"}
	database.DB.Create(&fleet)
	acc := models.FleetCreditAccount{
		FleetID:          fleet.ID,
		CurrentBalance:   100,
		AvailableBalance: 100,
	}
	database.DB.Create(&acc)

	body := []byte(`{"amount": 25, "session_id": "S-OK", "recharge_ref": "R-OK", "business_rule": "rule-1"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/fleets/f-apply-ok/credits/apply", body)
	c.Params = gin.Params{{Key: "id", Value: "f-apply-ok"}}

	handlers.ApplyCredits(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for successful apply, got %d body=%s", w.Code, w.Body.String())
	}

	// Ensure balances were updated downwards.
	var updated models.FleetCreditAccount
	if err := database.DB.First(&updated, "fleet_id = ?", fleet.ID).Error; err != nil {
		t.Fatalf("failed to reload account: %v", err)
	}
	if updated.AvailableBalance >= acc.AvailableBalance {
		t.Fatalf("expected available balance to decrease, before=%f after=%f", acc.AvailableBalance, updated.AvailableBalance)
	}
}


