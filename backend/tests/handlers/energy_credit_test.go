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

func TestGetEnergyCreditBalance_InvalidUserID(t *testing.T) {
        helpers.SetupTestDB(t)
        c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/invalid/energy-credits/balance", nil)
        c.Params = gin.Params{{Key: "id", Value: "invalid"}}

        handlers.GetEnergyCreditBalance(c)

        if w.Code != http.StatusBadRequest {
                t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetEnergyCreditBalance_UserNotFound(t *testing.T) {
        helpers.SetupTestDB(t)
        c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/99999/energy-credits/balance", nil)
        c.Params = gin.Params{{Key: "id", Value: "99999"}}

        handlers.GetEnergyCreditBalance(c)

        if w.Code != http.StatusNotFound {
                t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetEnergyCreditBalance_Success(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "credit-user", Email: "credit@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)

        c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/energy-credits/balance", nil)
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

        handlers.GetEnergyCreditBalance(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }

        var resp handlers.EnergyCreditBalanceResponse
        if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
                t.Fatalf("failed to unmarshal response: %v", err)
        }
        if resp.UserID != user.ID {
                t.Fatalf("expected user_id %d, got %d", user.ID, resp.UserID)
        }
        if resp.CurrentBalance != 0 {
                t.Fatalf("expected initial balance 0, got %f", resp.CurrentBalance)
        }
}

func TestGetEnergyCreditBalance_ExistingAccount(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "existing-credit", Email: "existing@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)

        account := models.EnergyCreditAccount{UserID: user.ID, CurrentBalance: 500.50}
        database.DB.Create(&account)

        c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/energy-credits/balance", nil)
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

        handlers.GetEnergyCreditBalance(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }

        var resp handlers.EnergyCreditBalanceResponse
        if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
                t.Fatalf("failed to unmarshal response: %v", err)
        }
        if resp.CurrentBalance != 500.50 {
                t.Fatalf("expected balance 500.50, got %f", resp.CurrentBalance)
        }
}

func TestGetEnergyCreditLedger_Success(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "ledger-user", Email: "ledger@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)

        account := models.EnergyCreditAccount{UserID: user.ID, CurrentBalance: 100}
        database.DB.Create(&account)

        entry := models.EnergyCreditLedgerEntry{
                AccountID: account.ID,
                EntryType: "credit",
                Amount:    100,
                Reason:    "earn",
        }
        database.DB.Create(&entry)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/energy-credits/ledger", map[string]string{"page": "1"})
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

        handlers.GetEnergyCreditLedger(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }

        var resp handlers.EnergyCreditLedgerResponse
        if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
                t.Fatalf("failed to unmarshal response: %v", err)
        }
        if len(resp.Entries) != 1 {
                t.Fatalf("expected 1 entry, got %d", len(resp.Entries))
        }
        if resp.Entries[0].Amount != 100 {
                t.Fatalf("expected amount 100, got %f", resp.Entries[0].Amount)
        }
}

func TestGetEnergyCreditLedger_FilterByEntryType(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "filter-user", Email: "filter@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)

        account := models.EnergyCreditAccount{UserID: user.ID, CurrentBalance: 50}
        database.DB.Create(&account)

        database.DB.Create(&models.EnergyCreditLedgerEntry{AccountID: account.ID, EntryType: "credit", Amount: 100, Reason: "earn"})
        database.DB.Create(&models.EnergyCreditLedgerEntry{AccountID: account.ID, EntryType: "debit", Amount: 50, Reason: "transfer_out"})

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/energy-credits/ledger", map[string]string{"entry_type": "credit"})
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

        handlers.GetEnergyCreditLedger(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }

        var resp handlers.EnergyCreditLedgerResponse
        json.Unmarshal(w.Body.Bytes(), &resp)
        if len(resp.Entries) != 1 {
                t.Fatalf("expected 1 credit entry, got %d", len(resp.Entries))
        }
}

func TestGetEnergyCreditTransfers_Success(t *testing.T) {
        helpers.SetupTestDB(t)
        user1 := models.User{Name: "transfer-user1", Email: "transfer1@test.com", Role: "B2C_CUSTOMER"}
        user2 := models.User{Name: "transfer-user2", Email: "transfer2@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user1)
        database.DB.Create(&user2)

        account1 := models.EnergyCreditAccount{UserID: user1.ID, CurrentBalance: 100}
        account2 := models.EnergyCreditAccount{UserID: user2.ID, CurrentBalance: 200}
        database.DB.Create(&account1)
        database.DB.Create(&account2)

        transfer := models.EnergyCreditTransfer{
                FromAccountID: account1.ID,
                ToAccountID:   account2.ID,
                Amount:        50,
                Status:        "completed",
        }
        database.DB.Create(&transfer)

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user1.ID, 10)+"/energy-credits/transfers", map[string]string{"page": "1"})
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user1.ID, 10)}}

        handlers.GetEnergyCreditTransfers(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }

        var resp handlers.EnergyCreditTransfersResponse
        json.Unmarshal(w.Body.Bytes(), &resp)
        if len(resp.Transfers) != 1 {
                t.Fatalf("expected 1 transfer, got %d", len(resp.Transfers))
        }
}

func TestGetEnergyCreditTransfers_DirectionFilter(t *testing.T) {
        helpers.SetupTestDB(t)
        user1 := models.User{Name: "dir-user1", Email: "dir1@test.com", Role: "B2C_CUSTOMER"}
        user2 := models.User{Name: "dir-user2", Email: "dir2@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user1)
        database.DB.Create(&user2)

        account1 := models.EnergyCreditAccount{UserID: user1.ID, CurrentBalance: 100}
        account2 := models.EnergyCreditAccount{UserID: user2.ID, CurrentBalance: 200}
        database.DB.Create(&account1)
        database.DB.Create(&account2)

        database.DB.Create(&models.EnergyCreditTransfer{FromAccountID: account1.ID, ToAccountID: account2.ID, Amount: 50, Status: "completed"})
        database.DB.Create(&models.EnergyCreditTransfer{FromAccountID: account2.ID, ToAccountID: account1.ID, Amount: 25, Status: "completed"})

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user1.ID, 10)+"/energy-credits/transfers", map[string]string{"direction": "sent"})
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user1.ID, 10)}}

        handlers.GetEnergyCreditTransfers(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }

        var resp handlers.EnergyCreditTransfersResponse
        json.Unmarshal(w.Body.Bytes(), &resp)
        if len(resp.Transfers) != 1 {
                t.Fatalf("expected 1 sent transfer, got %d", len(resp.Transfers))
        }
        if resp.Transfers[0].Amount != 50 {
                t.Fatalf("expected amount 50, got %f", resp.Transfers[0].Amount)
        }
}

func TestCreateEnergyCreditTransfer_Success(t *testing.T) {
        helpers.SetupTestDB(t)
        user1 := models.User{Name: "sender", Email: "sender@test.com", Role: "B2C_CUSTOMER"}
        user2 := models.User{Name: "receiver", Email: "receiver@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user1)
        database.DB.Create(&user2)

        account1 := models.EnergyCreditAccount{UserID: user1.ID, CurrentBalance: 500}
        account2 := models.EnergyCreditAccount{UserID: user2.ID, CurrentBalance: 100}
        database.DB.Create(&account1)
        database.DB.Create(&account2)

        body := []byte(`{"to_user_id": ` + strconv.FormatInt(user2.ID, 10) + `, "amount": 100, "description": "Test transfer"}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/"+strconv.FormatInt(user1.ID, 10)+"/energy-credits/transfers", body)
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user1.ID, 10)}}

        handlers.CreateEnergyCreditTransfer(c)

        if w.Code != http.StatusCreated {
                t.Fatalf("expected 201, got %d body=%s", w.Code, w.Body.String())
        }

        var fromAccount, toAccount models.EnergyCreditAccount
        database.DB.First(&fromAccount, account1.ID)
        database.DB.First(&toAccount, account2.ID)

        if fromAccount.CurrentBalance != 400 {
                t.Fatalf("expected sender balance 400, got %f", fromAccount.CurrentBalance)
        }
        if toAccount.CurrentBalance != 200 {
                t.Fatalf("expected receiver balance 200, got %f", toAccount.CurrentBalance)
        }

        var ledgerCount int64
        database.DB.Model(&models.EnergyCreditLedgerEntry{}).Count(&ledgerCount)
        if ledgerCount != 2 {
                t.Fatalf("expected 2 ledger entries, got %d", ledgerCount)
        }
}

func TestCreateEnergyCreditTransfer_SelfTransfer(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "self-transfer", Email: "self@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)

        account := models.EnergyCreditAccount{UserID: user.ID, CurrentBalance: 500}
        database.DB.Create(&account)

        body := []byte(`{"to_user_id": ` + strconv.FormatInt(user.ID, 10) + `, "amount": 100}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/energy-credits/transfers", body)
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

        handlers.CreateEnergyCreditTransfer(c)

        if w.Code != http.StatusBadRequest {
                t.Fatalf("expected 400 for self-transfer, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestCreateEnergyCreditTransfer_InsufficientBalance(t *testing.T) {
        helpers.SetupTestDB(t)
        user1 := models.User{Name: "poor-sender", Email: "poor@test.com", Role: "B2C_CUSTOMER"}
        user2 := models.User{Name: "rich-receiver", Email: "rich@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user1)
        database.DB.Create(&user2)

        account1 := models.EnergyCreditAccount{UserID: user1.ID, CurrentBalance: 50}
        account2 := models.EnergyCreditAccount{UserID: user2.ID, CurrentBalance: 100}
        database.DB.Create(&account1)
        database.DB.Create(&account2)

        body := []byte(`{"to_user_id": ` + strconv.FormatInt(user2.ID, 10) + `, "amount": 100}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/"+strconv.FormatInt(user1.ID, 10)+"/energy-credits/transfers", body)
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user1.ID, 10)}}

        handlers.CreateEnergyCreditTransfer(c)

        if w.Code != http.StatusBadRequest {
                t.Fatalf("expected 400 for insufficient balance, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestCreateEnergyCreditTransfer_RecipientNotFound(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "sender-alone", Email: "alone@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)

        account := models.EnergyCreditAccount{UserID: user.ID, CurrentBalance: 500}
        database.DB.Create(&account)

        body := []byte(`{"to_user_id": 99999, "amount": 100}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/energy-credits/transfers", body)
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

        handlers.CreateEnergyCreditTransfer(c)

        if w.Code != http.StatusNotFound {
                t.Fatalf("expected 404 for recipient not found, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestCreateEnergyCreditTransfer_InvalidAmount(t *testing.T) {
        helpers.SetupTestDB(t)
        user1 := models.User{Name: "invalid-sender", Email: "invalid@test.com", Role: "B2C_CUSTOMER"}
        user2 := models.User{Name: "invalid-receiver", Email: "invalid2@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user1)
        database.DB.Create(&user2)

        body := []byte(`{"to_user_id": ` + strconv.FormatInt(user2.ID, 10) + `, "amount": -100}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/"+strconv.FormatInt(user1.ID, 10)+"/energy-credits/transfers", body)
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user1.ID, 10)}}

        handlers.CreateEnergyCreditTransfer(c)

        if w.Code != http.StatusBadRequest {
                t.Fatalf("expected 400 for invalid amount, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestCreateEnergyCreditTransfer_WithEnergySource(t *testing.T) {
        helpers.SetupTestDB(t)
        user1 := models.User{Name: "es-sender", Email: "es-sender@test.com", Role: "B2C_CUSTOMER"}
        user2 := models.User{Name: "es-receiver", Email: "es-receiver@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user1)
        database.DB.Create(&user2)

        energySource := models.EnergySource{ID: "ES-TEST", Name: "Solar", Category: "renewable"}
        database.DB.Create(&energySource)

        account1 := models.EnergyCreditAccount{UserID: user1.ID, CurrentBalance: 500}
        account2 := models.EnergyCreditAccount{UserID: user2.ID, CurrentBalance: 100}
        database.DB.Create(&account1)
        database.DB.Create(&account2)

        body := []byte(`{"to_user_id": ` + strconv.FormatInt(user2.ID, 10) + `, "amount": 100, "energy_source_id": "ES-TEST"}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/"+strconv.FormatInt(user1.ID, 10)+"/energy-credits/transfers", body)
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user1.ID, 10)}}

        handlers.CreateEnergyCreditTransfer(c)

        if w.Code != http.StatusCreated {
                t.Fatalf("expected 201, got %d body=%s", w.Code, w.Body.String())
        }

        var transfer models.EnergyCreditTransfer
        database.DB.Last(&transfer)
        if transfer.EnergySourceID == nil || *transfer.EnergySourceID != "ES-TEST" {
                t.Fatalf("expected energy_source_id ES-TEST, got %v", transfer.EnergySourceID)
        }
}

func TestCreateEnergyCreditTransfer_InvalidEnergySource(t *testing.T) {
        helpers.SetupTestDB(t)
        user1 := models.User{Name: "bad-es-sender", Email: "bad-es@test.com", Role: "B2C_CUSTOMER"}
        user2 := models.User{Name: "bad-es-receiver", Email: "bad-es2@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user1)
        database.DB.Create(&user2)

        account1 := models.EnergyCreditAccount{UserID: user1.ID, CurrentBalance: 500}
        account2 := models.EnergyCreditAccount{UserID: user2.ID, CurrentBalance: 100}
        database.DB.Create(&account1)
        database.DB.Create(&account2)

        body := []byte(`{"to_user_id": ` + strconv.FormatInt(user2.ID, 10) + `, "amount": 100, "energy_source_id": "INVALID-ES"}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/"+strconv.FormatInt(user1.ID, 10)+"/energy-credits/transfers", body)
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user1.ID, 10)}}

        handlers.CreateEnergyCreditTransfer(c)

        if w.Code != http.StatusBadRequest {
                t.Fatalf("expected 400 for invalid energy source, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetEnergyCreditLedger_InvalidUserID(t *testing.T) {
        helpers.SetupTestDB(t)
        c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/invalid/energy-credits/ledger", nil)
        c.Params = gin.Params{{Key: "id", Value: "invalid"}}

        handlers.GetEnergyCreditLedger(c)

        if w.Code != http.StatusBadRequest {
                t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetEnergyCreditLedger_UserNotFound(t *testing.T) {
        helpers.SetupTestDB(t)
        c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/99999/energy-credits/ledger", nil)
        c.Params = gin.Params{{Key: "id", Value: "99999"}}

        handlers.GetEnergyCreditLedger(c)

        if w.Code != http.StatusNotFound {
                t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetEnergyCreditLedger_FilterByReason(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "reason-filter", Email: "reason@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)

        account := models.EnergyCreditAccount{UserID: user.ID, CurrentBalance: 50}
        database.DB.Create(&account)

        database.DB.Create(&models.EnergyCreditLedgerEntry{AccountID: account.ID, EntryType: "credit", Amount: 100, Reason: "earn"})
        database.DB.Create(&models.EnergyCreditLedgerEntry{AccountID: account.ID, EntryType: "debit", Amount: 50, Reason: "transfer_out"})

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/energy-credits/ledger", map[string]string{"reason": "earn"})
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

        handlers.GetEnergyCreditLedger(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }

        var resp handlers.EnergyCreditLedgerResponse
        json.Unmarshal(w.Body.Bytes(), &resp)
        if len(resp.Entries) != 1 {
                t.Fatalf("expected 1 earn entry, got %d", len(resp.Entries))
        }
}

func TestGetEnergyCreditLedger_WithPageSize(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "paging-user", Email: "paging@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)

        account := models.EnergyCreditAccount{UserID: user.ID, CurrentBalance: 100}
        database.DB.Create(&account)

        for i := 0; i < 5; i++ {
                database.DB.Create(&models.EnergyCreditLedgerEntry{AccountID: account.ID, EntryType: "credit", Amount: 10, Reason: "earn"})
        }

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/energy-credits/ledger", map[string]string{"page_size": "2"})
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

        handlers.GetEnergyCreditLedger(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }

        var resp handlers.EnergyCreditLedgerResponse
        json.Unmarshal(w.Body.Bytes(), &resp)
        if len(resp.Entries) != 2 {
                t.Fatalf("expected 2 entries per page, got %d", len(resp.Entries))
        }
        if resp.Pagination.TotalPages != 3 {
                t.Fatalf("expected 3 total pages, got %d", resp.Pagination.TotalPages)
        }
}

func TestGetEnergyCreditTransfers_InvalidUserID(t *testing.T) {
        helpers.SetupTestDB(t)
        c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/invalid/energy-credits/transfers", nil)
        c.Params = gin.Params{{Key: "id", Value: "invalid"}}

        handlers.GetEnergyCreditTransfers(c)

        if w.Code != http.StatusBadRequest {
                t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetEnergyCreditTransfers_UserNotFound(t *testing.T) {
        helpers.SetupTestDB(t)
        c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/99999/energy-credits/transfers", nil)
        c.Params = gin.Params{{Key: "id", Value: "99999"}}

        handlers.GetEnergyCreditTransfers(c)

        if w.Code != http.StatusNotFound {
                t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestGetEnergyCreditTransfers_ReceivedDirection(t *testing.T) {
        helpers.SetupTestDB(t)
        user1 := models.User{Name: "recv-user1", Email: "recv1@test.com", Role: "B2C_CUSTOMER"}
        user2 := models.User{Name: "recv-user2", Email: "recv2@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user1)
        database.DB.Create(&user2)

        account1 := models.EnergyCreditAccount{UserID: user1.ID, CurrentBalance: 100}
        account2 := models.EnergyCreditAccount{UserID: user2.ID, CurrentBalance: 200}
        database.DB.Create(&account1)
        database.DB.Create(&account2)

        database.DB.Create(&models.EnergyCreditTransfer{FromAccountID: account2.ID, ToAccountID: account1.ID, Amount: 50, Status: "completed"})

        c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user1.ID, 10)+"/energy-credits/transfers", map[string]string{"direction": "received"})
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user1.ID, 10)}}

        handlers.GetEnergyCreditTransfers(c)

        if w.Code != http.StatusOK {
                t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
        }

        var resp handlers.EnergyCreditTransfersResponse
        json.Unmarshal(w.Body.Bytes(), &resp)
        if len(resp.Transfers) != 1 {
                t.Fatalf("expected 1 received transfer, got %d", len(resp.Transfers))
        }
}

func TestEarnCreditsAndUpdateSustainability_RenewableEnergy(t *testing.T) {
        helpers.SetupTestDB(t)

        user := models.User{Name: "earn-renewable", Email: "earn-renewable@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)

        energySource := models.EnergySource{ID: "ES-SOLAR", Name: "Solar", Category: "renewable", CarbonIntensity: 0.05}
        database.DB.Create(&energySource)

        err := handlers.EarnCreditsAndUpdateSustainability(database.DB, user.ID, 30.0, 20.0, "ES-SOLAR")
        if err != nil {
                t.Fatalf("failed to earn credits: %v", err)
        }

        var account models.EnergyCreditAccount
        if err := database.DB.Where("user_id = ?", user.ID).First(&account).Error; err != nil {
                t.Fatalf("account not created: %v", err)
        }
        if account.CurrentBalance != 30.0 {
                t.Fatalf("expected balance 30.0, got %f", account.CurrentBalance)
        }

        var score models.SustainabilityScore
        if err := database.DB.Where("user_id = ?", user.ID).First(&score).Error; err != nil {
                t.Fatalf("sustainability score not created: %v", err)
        }
        if score.TotalSessionCount != 1 {
                t.Fatalf("expected session count 1, got %d", score.TotalSessionCount)
        }
        if score.RenewablePercent != 100.0 {
                t.Fatalf("expected renewable percent 100, got %f", score.RenewablePercent)
        }
        if score.GreenScore <= 0 {
                t.Fatalf("expected positive green score, got %f", score.GreenScore)
        }
        if score.CarbonSavedKg <= 0 {
                t.Fatalf("expected positive carbon saved, got %f", score.CarbonSavedKg)
        }

        var ledgerCount int64
        database.DB.Model(&models.EnergyCreditLedgerEntry{}).Where("account_id = ?", account.ID).Count(&ledgerCount)
        if ledgerCount != 1 {
                t.Fatalf("expected 1 ledger entry, got %d", ledgerCount)
        }
}

func TestEarnCreditsAndUpdateSustainability_NonRenewableEnergy(t *testing.T) {
        helpers.SetupTestDB(t)

        user := models.User{Name: "earn-grid", Email: "earn-grid@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)

        energySource := models.EnergySource{ID: "ES-GRID", Name: "Grid Coal", Category: "non-renewable", CarbonIntensity: 0.95}
        database.DB.Create(&energySource)

        err := handlers.EarnCreditsAndUpdateSustainability(database.DB, user.ID, 20.0, 20.0, "ES-GRID")
        if err != nil {
                t.Fatalf("failed to earn credits: %v", err)
        }

        var score models.SustainabilityScore
        database.DB.Where("user_id = ?", user.ID).First(&score)

        if score.RenewablePercent != 0.0 {
                t.Fatalf("expected renewable percent 0 for grid energy, got %f", score.RenewablePercent)
        }
        if score.GreenScore != 0.5 {
                t.Fatalf("expected green score 0.5 for non-renewable, got %f", score.GreenScore)
        }
}

func TestEarnCreditsAndUpdateSustainability_MultipleEarns(t *testing.T) {
        helpers.SetupTestDB(t)

        user := models.User{Name: "multi-earn", Email: "multi-earn@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)

        solarSource := models.EnergySource{ID: "ES-MULTI-SOLAR", Name: "Solar", Category: "renewable", CarbonIntensity: 0.05}
        gridSource := models.EnergySource{ID: "ES-MULTI-GRID", Name: "Grid", Category: "non-renewable", CarbonIntensity: 0.95}
        database.DB.Create(&solarSource)
        database.DB.Create(&gridSource)

        handlers.EarnCreditsAndUpdateSustainability(database.DB, user.ID, 15.0, 10.0, "ES-MULTI-SOLAR")
        handlers.EarnCreditsAndUpdateSustainability(database.DB, user.ID, 10.0, 10.0, "ES-MULTI-GRID")
        handlers.EarnCreditsAndUpdateSustainability(database.DB, user.ID, 15.0, 10.0, "ES-MULTI-SOLAR")

        var account models.EnergyCreditAccount
        database.DB.Where("user_id = ?", user.ID).First(&account)
        if account.CurrentBalance != 40.0 {
                t.Fatalf("expected balance 40.0, got %f", account.CurrentBalance)
        }

        var score models.SustainabilityScore
        database.DB.Where("user_id = ?", user.ID).First(&score)
        if score.TotalSessionCount != 3 {
                t.Fatalf("expected session count 3, got %d", score.TotalSessionCount)
        }

        expectedRenewablePercent := (2.0 / 3.0) * 100
        if score.RenewablePercent < expectedRenewablePercent-1 || score.RenewablePercent > expectedRenewablePercent+1 {
                t.Fatalf("expected renewable percent ~66.67, got %f", score.RenewablePercent)
        }

        var ledgerCount int64
        database.DB.Model(&models.EnergyCreditLedgerEntry{}).Where("account_id = ?", account.ID).Count(&ledgerCount)
        if ledgerCount != 3 {
                t.Fatalf("expected 3 ledger entries, got %d", ledgerCount)
        }
}

func TestEarnCreditsAndUpdateSustainability_InvalidEnergySource(t *testing.T) {
        helpers.SetupTestDB(t)

        user := models.User{Name: "earn-invalid", Email: "earn-invalid@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)

        err := handlers.EarnCreditsAndUpdateSustainability(database.DB, user.ID, 20.0, 20.0, "INVALID-SOURCE")
        if err == nil {
                t.Fatal("expected error for invalid energy source")
        }
}

func TestSellEnergyCredits_Success(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "sell-user", Email: "sell@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)
        account := models.EnergyCreditAccount{UserID: user.ID, CurrentBalance: 500}
        database.DB.Create(&account)

        body := []byte(`{"amount": 100, "description": "Sold on marketplace"}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/energy-credits/sell", body)
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

        handlers.SellEnergyCreditHandler(c)

        if w.Code != http.StatusCreated {
                t.Fatalf("expected 201, got %d body=%s", w.Code, w.Body.String())
        }

        var updatedAccount models.EnergyCreditAccount
        database.DB.First(&updatedAccount, account.ID)
        if updatedAccount.CurrentBalance != 400 {
                t.Fatalf("expected balance 400 after sell, got %f", updatedAccount.CurrentBalance)
        }

        var entry models.EnergyCreditLedgerEntry
        database.DB.Last(&entry)
        if entry.EntryType != "debit" {
                t.Fatalf("expected entry_type debit, got %s", entry.EntryType)
        }
        if entry.Reason != "sell" {
                t.Fatalf("expected reason sell, got %s", entry.Reason)
        }
        if entry.Amount != 100 {
                t.Fatalf("expected amount 100, got %f", entry.Amount)
        }
}

func TestSellEnergyCredits_InsufficientBalance(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "sell-poor", Email: "sell-poor@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)
        account := models.EnergyCreditAccount{UserID: user.ID, CurrentBalance: 50}
        database.DB.Create(&account)

        body := []byte(`{"amount": 100}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/energy-credits/sell", body)
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

        handlers.SellEnergyCreditHandler(c)

        if w.Code != http.StatusBadRequest {
                t.Fatalf("expected 400 for insufficient balance, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestSellEnergyCredits_InvalidUserID(t *testing.T) {
        helpers.SetupTestDB(t)
        body := []byte(`{"amount": 100}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/invalid/energy-credits/sell", body)
        c.Params = gin.Params{{Key: "id", Value: "invalid"}}

        handlers.SellEnergyCreditHandler(c)

        if w.Code != http.StatusBadRequest {
                t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestSellEnergyCredits_UserNotFound(t *testing.T) {
        helpers.SetupTestDB(t)
        body := []byte(`{"amount": 100}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/99999/energy-credits/sell", body)
        c.Params = gin.Params{{Key: "id", Value: "99999"}}

        handlers.SellEnergyCreditHandler(c)

        if w.Code != http.StatusNotFound {
                t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestSellEnergyCredits_InvalidBody(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "sell-bad", Email: "sell-bad@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)

        body := []byte(`{"amount": -50}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/energy-credits/sell", body)
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

        handlers.SellEnergyCreditHandler(c)

        if w.Code != http.StatusBadRequest {
                t.Fatalf("expected 400 for invalid amount, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestSellEnergyCredits_WithEnergySource(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "sell-es", Email: "sell-es@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)
        account := models.EnergyCreditAccount{UserID: user.ID, CurrentBalance: 500}
        database.DB.Create(&account)
        energySource := models.EnergySource{ID: "ES-SELL", Name: "Solar", Category: "renewable"}
        database.DB.Create(&energySource)

        body := []byte(`{"amount": 50, "energy_source_id": "ES-SELL"}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/energy-credits/sell", body)
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

        handlers.SellEnergyCreditHandler(c)

        if w.Code != http.StatusCreated {
                t.Fatalf("expected 201, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestSellEnergyCredits_InvalidEnergySource(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "sell-bad-es", Email: "sell-bad-es@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)
        account := models.EnergyCreditAccount{UserID: user.ID, CurrentBalance: 500}
        database.DB.Create(&account)

        body := []byte(`{"amount": 50, "energy_source_id": "INVALID-ES"}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/energy-credits/sell", body)
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

        handlers.SellEnergyCreditHandler(c)

        if w.Code != http.StatusBadRequest {
                t.Fatalf("expected 400 for invalid energy source, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestSellEnergyCredits_DefaultDescription(t *testing.T) {
        helpers.SetupTestDB(t)
        user := models.User{Name: "sell-default", Email: "sell-default@test.com", Role: "B2C_CUSTOMER"}
        database.DB.Create(&user)
        account := models.EnergyCreditAccount{UserID: user.ID, CurrentBalance: 200}
        database.DB.Create(&account)

        body := []byte(`{"amount": 25}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/"+strconv.FormatInt(user.ID, 10)+"/energy-credits/sell", body)
        c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

        handlers.SellEnergyCreditHandler(c)

        if w.Code != http.StatusCreated {
                t.Fatalf("expected 201, got %d body=%s", w.Code, w.Body.String())
        }

        var entry models.EnergyCreditLedgerEntry
        database.DB.Last(&entry)
        if entry.Description != "Credits sold" {
                t.Fatalf("expected default description 'Credits sold', got %q", entry.Description)
        }
}

func TestCreateEnergyCreditTransfer_InvalidUserID(t *testing.T) {
        helpers.SetupTestDB(t)
        body := []byte(`{"to_user_id": 1, "amount": 100}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/invalid/energy-credits/transfers", body)
        c.Params = gin.Params{{Key: "id", Value: "invalid"}}

        handlers.CreateEnergyCreditTransfer(c)

        if w.Code != http.StatusBadRequest {
                t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
        }
}

func TestCreateEnergyCreditTransfer_SenderNotFound(t *testing.T) {
        helpers.SetupTestDB(t)
        body := []byte(`{"to_user_id": 1, "amount": 100}`)
        c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users/99999/energy-credits/transfers", body)
        c.Params = gin.Params{{Key: "id", Value: "99999"}}

        handlers.CreateEnergyCreditTransfer(c)

        if w.Code != http.StatusNotFound {
                t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
        }
}
