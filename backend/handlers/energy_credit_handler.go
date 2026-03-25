package handlers

import (
        "net/http"
        "strconv"
        "time"

        "github.com/gin-gonic/gin"
        "gorm.io/gorm"

        "voltlink-backend/database"
        "voltlink-backend/models"
)

// --- Response Types ---

type EnergyCreditBalanceResponse struct {
        AccountID      int64   `json:"account_id"`
        UserID         int64   `json:"user_id"`
        CurrentBalance float64 `json:"current_balance"`
}

type EnergyCreditLedgerResponse struct {
        Entries    []models.EnergyCreditLedgerEntry `json:"entries"`
        Pagination PaginationMeta                   `json:"pagination"`
}

type EnergyCreditTransfersResponse struct {
        Transfers  []models.EnergyCreditTransfer `json:"transfers"`
        Pagination PaginationMeta                `json:"pagination"`
}

// --- Request Types ---

type CreateTransferRequest struct {
        ToUserID       int64   `json:"to_user_id" binding:"required"`
        Amount         float64 `json:"amount" binding:"required,gt=0"`
        EnergySourceID *string `json:"energy_source_id"`
        Description    string  `json:"description"`
}

type SellCreditsRequest struct {
        Amount         float64 `json:"amount" binding:"required,gt=0"`
        EnergySourceID *string `json:"energy_source_id"`
        Description    string  `json:"description"`
}

// --- Helper Functions ---

// getOrCreateAccount retrieves or creates an energy credit account for a user.
func getOrCreateAccount(db *gorm.DB, userID int64) (*models.EnergyCreditAccount, error) {
        var account models.EnergyCreditAccount
        err := db.Where("user_id = ?", userID).First(&account).Error
        if err == gorm.ErrRecordNotFound {
                account = models.EnergyCreditAccount{
                        UserID:         userID,
                        CurrentBalance: 0,
                }
                if err := db.Create(&account).Error; err != nil {
                        return nil, err
                }
                return &account, nil
        }
        if err != nil {
                return nil, err
        }
        return &account, nil
}

// --- Handlers ---

// GetEnergyCreditBalance godoc
// @Summary Get user energy credit balance
// @Description Get or create the energy credit account for a user and return the current balance
// @Tags energy-credits
// @Accept json
// @Produce json
// @Param id path int true "User ID"
// @Success 200 {object} EnergyCreditBalanceResponse
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /users/{id}/energy-credits/balance [get]
func GetEnergyCreditBalance(c *gin.Context) {
        userID, err := strconv.ParseInt(c.Param("id"), 10, 64)
        if err != nil {
                c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
                return
        }

        var user models.User
        if err := database.DB.First(&user, userID).Error; err != nil {
                if err == gorm.ErrRecordNotFound {
                        c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
                        return
                }
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }

        account, err := getOrCreateAccount(database.DB, userID)
        if err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }

        c.JSON(http.StatusOK, EnergyCreditBalanceResponse{
                AccountID:      account.ID,
                UserID:         account.UserID,
                CurrentBalance: account.CurrentBalance,
        })
}

// GetEnergyCreditLedger godoc
// @Summary Get user energy credit ledger
// @Description Get paginated ledger history for a user's energy credit account with optional filters
// @Tags energy-credits
// @Accept json
// @Produce json
// @Param id path int true "User ID"
// @Param page query int false "Page number (default 1)"
// @Param page_size query int false "Page size (default 20)"
// @Param entry_type query string false "Filter by entry type (credit, debit)"
// @Param reason query string false "Filter by reason (earn, transfer_in, transfer_out, adjustment)"
// @Param energy_source_id query string false "Filter by energy source ID"
// @Param from query string false "Start date (RFC3339 format)"
// @Param to query string false "End date (RFC3339 format)"
// @Success 200 {object} EnergyCreditLedgerResponse
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /users/{id}/energy-credits/ledger [get]
func GetEnergyCreditLedger(c *gin.Context) {
        userID, err := strconv.ParseInt(c.Param("id"), 10, 64)
        if err != nil {
                c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
                return
        }

        var user models.User
        if err := database.DB.First(&user, userID).Error; err != nil {
                if err == gorm.ErrRecordNotFound {
                        c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
                        return
                }
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }

        account, err := getOrCreateAccount(database.DB, userID)
        if err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }

        page := 1
        pageSize := 20
        if p := c.Query("page"); p != "" {
                if parsed, err := strconv.Atoi(p); err == nil && parsed > 0 {
                        page = parsed
                }
        }
        if ps := c.Query("page_size"); ps != "" {
                if parsed, err := strconv.Atoi(ps); err == nil && parsed > 0 && parsed <= 100 {
                        pageSize = parsed
                }
        }

        query := database.DB.Model(&models.EnergyCreditLedgerEntry{}).
                Where("account_id = ?", account.ID).
                Preload("EnergySource").
                Preload("CounterpartyAccount")

        if entryType := c.Query("entry_type"); entryType != "" {
                query = query.Where("entry_type = ?", entryType)
        }
        if reason := c.Query("reason"); reason != "" {
                query = query.Where("reason = ?", reason)
        }
        if energySourceID := c.Query("energy_source_id"); energySourceID != "" {
                query = query.Where("energy_source_id = ?", energySourceID)
        }
        if from := c.Query("from"); from != "" {
                if t, err := time.Parse(time.RFC3339, from); err == nil {
                        query = query.Where("created_at >= ?", t)
                }
        }
        if to := c.Query("to"); to != "" {
                if t, err := time.Parse(time.RFC3339, to); err == nil {
                        query = query.Where("created_at <= ?", t)
                }
        }

        var total int64
        query.Count(&total)

        var entries []models.EnergyCreditLedgerEntry
        offset := (page - 1) * pageSize
        if err := query.Order("created_at DESC").Offset(offset).Limit(pageSize).Find(&entries).Error; err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }

        totalPages := int(total) / pageSize
        if int(total)%pageSize > 0 {
                totalPages++
        }

        c.JSON(http.StatusOK, EnergyCreditLedgerResponse{
                Entries: entries,
                Pagination: PaginationMeta{
                        Page:       page,
                        PageSize:   pageSize,
                        Total:      total,
                        TotalPages: totalPages,
                },
        })
}

// GetEnergyCreditTransfers godoc
// @Summary Get user energy credit transfers
// @Description Get paginated transfer history where the user is sender or receiver
// @Tags energy-credits
// @Accept json
// @Produce json
// @Param id path int true "User ID"
// @Param page query int false "Page number (default 1)"
// @Param page_size query int false "Page size (default 20)"
// @Param direction query string false "Filter by direction (sent, received)"
// @Success 200 {object} EnergyCreditTransfersResponse
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /users/{id}/energy-credits/transfers [get]
func GetEnergyCreditTransfers(c *gin.Context) {
        userID, err := strconv.ParseInt(c.Param("id"), 10, 64)
        if err != nil {
                c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
                return
        }

        var user models.User
        if err := database.DB.First(&user, userID).Error; err != nil {
                if err == gorm.ErrRecordNotFound {
                        c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
                        return
                }
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }

        account, err := getOrCreateAccount(database.DB, userID)
        if err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }

        page := 1
        pageSize := 20
        if p := c.Query("page"); p != "" {
                if parsed, err := strconv.Atoi(p); err == nil && parsed > 0 {
                        page = parsed
                }
        }
        if ps := c.Query("page_size"); ps != "" {
                if parsed, err := strconv.Atoi(ps); err == nil && parsed > 0 && parsed <= 100 {
                        pageSize = parsed
                }
        }

        query := database.DB.Model(&models.EnergyCreditTransfer{}).
                Preload("FromAccount.User").
                Preload("ToAccount.User").
                Preload("EnergySource")

        direction := c.Query("direction")
        switch direction {
        case "sent":
                query = query.Where("from_account_id = ?", account.ID)
        case "received":
                query = query.Where("to_account_id = ?", account.ID)
        default:
                query = query.Where("from_account_id = ? OR to_account_id = ?", account.ID, account.ID)
        }

        var total int64
        query.Count(&total)

        var transfers []models.EnergyCreditTransfer
        offset := (page - 1) * pageSize
        if err := query.Order("created_at DESC").Offset(offset).Limit(pageSize).Find(&transfers).Error; err != nil {
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }

        totalPages := int(total) / pageSize
        if int(total)%pageSize > 0 {
                totalPages++
        }

        c.JSON(http.StatusOK, EnergyCreditTransfersResponse{
                Transfers: transfers,
                Pagination: PaginationMeta{
                        Page:       page,
                        PageSize:   pageSize,
                        Total:      total,
                        TotalPages: totalPages,
                },
        })
}

// CreateEnergyCreditTransfer godoc
// @Summary Transfer energy credits
// @Description Execute an atomic transfer of energy credits between two user accounts
// @Tags energy-credits
// @Accept json
// @Produce json
// @Param id path int true "Sender User ID"
// @Param transfer body CreateTransferRequest true "Transfer details"
// @Success 201 {object} models.EnergyCreditTransfer
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /users/{id}/energy-credits/transfers [post]
func CreateEnergyCreditTransfer(c *gin.Context) {
        fromUserID, err := strconv.ParseInt(c.Param("id"), 10, 64)
        if err != nil {
                c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
                return
        }

        var req CreateTransferRequest
        if err := c.ShouldBindJSON(&req); err != nil {
                c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
                return
        }

        if fromUserID == req.ToUserID {
                c.JSON(http.StatusBadRequest, gin.H{"error": "Cannot transfer to the same account"})
                return
        }

        var fromUser, toUser models.User
        if err := database.DB.First(&fromUser, fromUserID).Error; err != nil {
                if err == gorm.ErrRecordNotFound {
                        c.JSON(http.StatusNotFound, gin.H{"error": "Sender user not found"})
                        return
                }
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }
        if err := database.DB.First(&toUser, req.ToUserID).Error; err != nil {
                if err == gorm.ErrRecordNotFound {
                        c.JSON(http.StatusNotFound, gin.H{"error": "Recipient user not found"})
                        return
                }
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }

        if req.EnergySourceID != nil {
                var energySource models.EnergySource
                if err := database.DB.First(&energySource, "id = ?", *req.EnergySourceID).Error; err != nil {
                        if err == gorm.ErrRecordNotFound {
                                c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid energy source ID"})
                                return
                        }
                        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                        return
                }
        }

        var transfer models.EnergyCreditTransfer
        err = database.DB.Transaction(func(tx *gorm.DB) error {
                fromAccount, err := getOrCreateAccount(tx, fromUserID)
                if err != nil {
                        return err
                }

                toAccount, err := getOrCreateAccount(tx, req.ToUserID)
                if err != nil {
                        return err
                }

                if fromAccount.CurrentBalance < req.Amount {
                        return gorm.ErrInvalidData
                }

                now := time.Now()
                transfer = models.EnergyCreditTransfer{
                        FromAccountID:  fromAccount.ID,
                        ToAccountID:    toAccount.ID,
                        Amount:         req.Amount,
                        Status:         "completed",
                        EnergySourceID: req.EnergySourceID,
                        Description:    req.Description,
                        CompletedAt:    &now,
                }
                if err := tx.Create(&transfer).Error; err != nil {
                        return err
                }

                debitEntry := models.EnergyCreditLedgerEntry{
                        AccountID:             fromAccount.ID,
                        EntryType:             "debit",
                        Amount:                req.Amount,
                        Reason:                "transfer_out",
                        EnergySourceID:        req.EnergySourceID,
                        CounterpartyAccountID: &toAccount.ID,
                        TransferID:            &transfer.ID,
                        Description:           req.Description,
                }
                if err := tx.Create(&debitEntry).Error; err != nil {
                        return err
                }

                creditEntry := models.EnergyCreditLedgerEntry{
                        AccountID:             toAccount.ID,
                        EntryType:             "credit",
                        Amount:                req.Amount,
                        Reason:                "transfer_in",
                        EnergySourceID:        req.EnergySourceID,
                        CounterpartyAccountID: &fromAccount.ID,
                        TransferID:            &transfer.ID,
                        Description:           req.Description,
                }
                if err := tx.Create(&creditEntry).Error; err != nil {
                        return err
                }

                if err := tx.Model(fromAccount).Update("current_balance", gorm.Expr("current_balance - ?", req.Amount)).Error; err != nil {
                        return err
                }
                if err := tx.Model(toAccount).Update("current_balance", gorm.Expr("current_balance + ?", req.Amount)).Error; err != nil {
                        return err
                }

                return nil
        })

        if err != nil {
                if err == gorm.ErrInvalidData {
                        c.JSON(http.StatusBadRequest, gin.H{"error": "Insufficient balance"})
                        return
                }
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }

        database.DB.Preload("FromAccount.User").Preload("ToAccount.User").Preload("EnergySource").First(&transfer, transfer.ID)

        c.JSON(http.StatusCreated, transfer)
}

// EarnCreditsAndUpdateSustainability awards energy credits to a user and updates their sustainability score.
// This should be called when a charging session completes.
func EarnCreditsAndUpdateSustainability(db *gorm.DB, userID int64, creditsEarned float64, kwhCharged float64, energySourceID string) error {
        return db.Transaction(func(tx *gorm.DB) error {
                account, err := getOrCreateAccount(tx, userID)
                if err != nil {
                        return err
                }

                var energySource models.EnergySource
                if err := tx.First(&energySource, "id = ?", energySourceID).Error; err != nil {
                        return err
                }

                ledgerEntry := models.EnergyCreditLedgerEntry{
                        AccountID:      account.ID,
                        EntryType:      "credit",
                        Amount:         creditsEarned,
                        Reason:         "earn",
                        EnergySourceID: &energySourceID,
                        Description:    "Charging session credits - " + energySource.Name,
                }
                if err := tx.Create(&ledgerEntry).Error; err != nil {
                        return err
                }

                if err := tx.Model(account).Update("current_balance", gorm.Expr("current_balance + ?", creditsEarned)).Error; err != nil {
                        return err
                }

                if err := updateSustainabilityScore(tx, userID, kwhCharged, &energySource); err != nil {
                        return err
                }

                return nil
        })
}

// SellEnergyCreditHandler godoc
// @Summary Sell energy credits
// @Description Sell (redeem) energy credits from the user's account, debiting the balance
// @Tags energy-credits
// @Accept json
// @Produce json
// @Param id path int true "User ID"
// @Param sell body SellCreditsRequest true "Sell details"
// @Success 201 {object} models.EnergyCreditLedgerEntry
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /users/{id}/energy-credits/sell [post]
func SellEnergyCreditHandler(c *gin.Context) {
        userID, err := strconv.ParseInt(c.Param("id"), 10, 64)
        if err != nil {
                c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
                return
        }

        var req SellCreditsRequest
        if err := c.ShouldBindJSON(&req); err != nil {
                c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
                return
        }

        var user models.User
        if err := database.DB.First(&user, userID).Error; err != nil {
                if err == gorm.ErrRecordNotFound {
                        c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
                        return
                }
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }

        if req.EnergySourceID != nil {
                var energySource models.EnergySource
                if err := database.DB.First(&energySource, "id = ?", *req.EnergySourceID).Error; err != nil {
                        if err == gorm.ErrRecordNotFound {
                                c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid energy source ID"})
                                return
                        }
                        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                        return
                }
        }

        var ledgerEntry models.EnergyCreditLedgerEntry
        err = database.DB.Transaction(func(tx *gorm.DB) error {
                account, err := getOrCreateAccount(tx, userID)
                if err != nil {
                        return err
                }

                if account.CurrentBalance < req.Amount {
                        return gorm.ErrInvalidData
                }

                description := req.Description
                if description == "" {
                        description = "Credits sold"
                }

                ledgerEntry = models.EnergyCreditLedgerEntry{
                        AccountID:      account.ID,
                        EntryType:      "debit",
                        Amount:         req.Amount,
                        Reason:         "sell",
                        EnergySourceID: req.EnergySourceID,
                        Description:    description,
                }
                if err := tx.Create(&ledgerEntry).Error; err != nil {
                        return err
                }

                if err := tx.Model(account).Update("current_balance", gorm.Expr("current_balance - ?", req.Amount)).Error; err != nil {
                        return err
                }

                return nil
        })

        if err != nil {
                if err == gorm.ErrInvalidData {
                        c.JSON(http.StatusBadRequest, gin.H{"error": "Insufficient balance"})
                        return
                }
                c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
                return
        }

        database.DB.Preload("EnergySource").First(&ledgerEntry, ledgerEntry.ID)

        c.JSON(http.StatusCreated, ledgerEntry)
}

// updateSustainabilityScore updates a user's sustainability metrics based on a charging session.
func updateSustainabilityScore(db *gorm.DB, userID int64, kwhCharged float64, energySource *models.EnergySource) error {
        var score models.SustainabilityScore
        err := db.Where("user_id = ?", userID).First(&score).Error
        if err == gorm.ErrRecordNotFound {
                score = models.SustainabilityScore{
                        UserID:            userID,
                        GreenScore:        0,
                        CarbonSavedKg:     0,
                        RenewablePercent:  0,
                        TotalSessionCount: 0,
                }
                if err := db.Create(&score).Error; err != nil {
                        return err
                }
        } else if err != nil {
                return err
        }

        isRenewable := energySource.Category == "renewable"

        gridCarbonIntensity := 0.82
        carbonSaved := kwhCharged * (gridCarbonIntensity - energySource.CarbonIntensity)
        if carbonSaved < 0 {
                carbonSaved = 0
        }

        newSessionCount := score.TotalSessionCount + 1
        renewableSessions := float64(score.TotalSessionCount) * (score.RenewablePercent / 100)
        if isRenewable {
                renewableSessions++
        }
        newRenewablePercent := (renewableSessions / float64(newSessionCount)) * 100

        greenScoreIncrease := 0.0
        if isRenewable {
                greenScoreIncrease = 2.0 + (kwhCharged * 0.05)
        } else {
                greenScoreIncrease = 0.5
        }
        newGreenScore := score.GreenScore + greenScoreIncrease
        if newGreenScore > 100 {
                newGreenScore = 100
        }

        return db.Model(&score).Updates(map[string]interface{}{
                "green_score":         newGreenScore,
                "carbon_saved_kg":     score.CarbonSavedKg + carbonSaved,
                "renewable_percent":   newRenewablePercent,
                "total_session_count": newSessionCount,
        }).Error
}
