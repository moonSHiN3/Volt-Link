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

func TestGetUserCredits_InvalidUserID(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/foo/credits", nil)
	c.Params = gin.Params{{Key: "id", Value: "foo"}}

	handlers.GetUserCredits(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for invalid user ID, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetUserCredits_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)
	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/99999/credits", nil)
	c.Params = gin.Params{{Key: "id", Value: "99999"}}

	handlers.GetUserCredits(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestTransferCredits_SourceNotFound(t *testing.T) {
	helpers.SetupTestDB(t)
	body := []byte(`{"from_account_id": "nonexistent", "to_account_id": "other", "amount": 10}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/b2c/credits/transfer", body)

	handlers.TransferCredits(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404 (source not found), got %d body=%s", w.Code, w.Body.String())
	}
}

func TestTransferCredits_InsufficientBalance(t *testing.T) {
	helpers.SetupTestDB(t)
	userFrom := models.User{Name: "u1", Email: "u1@cred.test", Role: "driver"}
	userTo := models.User{Name: "u2", Email: "u2@cred.test", Role: "driver"}
	database.DB.Create(&userFrom)
	database.DB.Create(&userTo)
	accFrom := models.EnergyCreditAccount{ID: "acc-from", UserID: userFrom.ID, CurrentBalance: 5}
	accTo := models.EnergyCreditAccount{ID: "acc-to", UserID: userTo.ID, CurrentBalance: 0}
	database.DB.Create(&accFrom)
	database.DB.Create(&accTo)

	body := []byte(`{"from_account_id": "acc-from", "to_account_id": "acc-to", "amount": 100}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/b2c/credits/transfer", body)

	handlers.TransferCredits(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 (insufficient balance), got %d body=%s", w.Code, w.Body.String())
	}
}

func TestSellCredits_AccountNotFound(t *testing.T) {
	helpers.SetupTestDB(t)
	body := []byte(`{"account_id": "nonexistent", "amount": 10}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/b2c/credits/sell", body)

	handlers.SellCredits(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestSellCredits_InsufficientBalance(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-sell", Email: "u-sell@cred.test", Role: "driver"}
	database.DB.Create(&user)
	acc := models.EnergyCreditAccount{ID: "acc-sell", UserID: user.ID, CurrentBalance: 2}
	database.DB.Create(&acc)

	body := []byte(`{"account_id": "acc-sell", "amount": 10}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/b2c/credits/sell", body)

	handlers.SellCredits(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 (insufficient balance), got %d body=%s", w.Code, w.Body.String())
	}
}

func TestEarnCredits_AccountNotFound(t *testing.T) {
	helpers.SetupTestDB(t)
	body := []byte(`{"account_id": "nonexistent", "session_id": "s1", "amount": 5, "type": "energy_credit"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/b2c/credits/earn", body)

	handlers.EarnCredits(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestEarnCredits_InvalidType(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-earn", Email: "u-earn@cred.test", Role: "driver"}
	database.DB.Create(&user)
	acc := models.EnergyCreditAccount{ID: "acc-earn", UserID: user.ID, CurrentBalance: 0}
	database.DB.Create(&acc)

	body := []byte(`{"account_id": "acc-earn", "session_id": "s1", "amount": 5, "type": "invalid_type"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/b2c/credits/earn", body)

	handlers.EarnCredits(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 (invalid type), got %d body=%s", w.Code, w.Body.String())
	}
}

func TestEarnCredits_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-earn-ok", Email: "u-earn-ok@cred.test", Role: "driver"}
	database.DB.Create(&user)
	acc := models.EnergyCreditAccount{ID: "acc-earn-ok", UserID: user.ID, CurrentBalance: 10}
	database.DB.Create(&acc)

	body := []byte(`{"account_id": "acc-earn-ok", "session_id": "sess-1", "amount": 5, "type": "energy_credit"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/b2c/credits/earn", body)

	handlers.EarnCredits(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestTransferCredits_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	userFrom := models.User{Name: "u-t1", Email: "u-t1@cred.test", Role: "driver"}
	userTo := models.User{Name: "u-t2", Email: "u-t2@cred.test", Role: "driver"}
	database.DB.Create(&userFrom)
	database.DB.Create(&userTo)
	accFrom := models.EnergyCreditAccount{ID: "acc-t-from", UserID: userFrom.ID, CurrentBalance: 100}
	accTo := models.EnergyCreditAccount{ID: "acc-t-to", UserID: userTo.ID, CurrentBalance: 0}
	database.DB.Create(&accFrom)
	database.DB.Create(&accTo)

	body := []byte(`{"from_account_id": "acc-t-from", "to_account_id": "acc-t-to", "amount": 30, "description": "gift"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/b2c/credits/transfer", body)

	handlers.TransferCredits(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestSellCredits_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-sell-ok", Email: "u-sell-ok@cred.test", Role: "driver"}
	database.DB.Create(&user)
	acc := models.EnergyCreditAccount{ID: "acc-sell-ok", UserID: user.ID, CurrentBalance: 20}
	database.DB.Create(&acc)

	body := []byte(`{"account_id": "acc-sell-ok", "amount": 10, "description": "cash out"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/b2c/credits/sell", body)

	handlers.SellCredits(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetUserCredits_Success(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "u-cred", Email: "u-cred@cred.test", Role: "driver"}
	database.DB.Create(&user)
	acc := models.EnergyCreditAccount{ID: "acc-get", UserID: user.ID, CurrentBalance: 50}
	database.DB.Create(&acc)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/credits", nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.GetUserCredits(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}
