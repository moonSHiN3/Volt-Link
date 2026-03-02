package handlers

import (
	"fmt"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

// --- Request Types ---

type TransferCreditsRequest struct {
	FromAccountID string  `json:"from_account_id" binding:"required"`
	ToAccountID   string  `json:"to_account_id" binding:"required"`
	Amount        float64 `json:"amount" binding:"required,gt=0"`
	Description   string  `json:"description"`
}

type SellCreditsRequest struct {
	AccountID   string  `json:"account_id" binding:"required"`
	Amount      float64 `json:"amount" binding:"required,gt=0"`
	Description string  `json:"description"`
}

type EarnCreditsRequest struct {
	AccountID string  `json:"account_id" binding:"required"`
	SessionID string  `json:"session_id" binding:"required"`
	Amount    float64 `json:"amount" binding:"required,gt=0"`
	Type      string  `json:"type" binding:"required,oneof=energy_credit v2g_credit green_credit battery_credit"` // energy_credit, v2g_credit, green_credit, battery_credit
}

// GetUserCredits godoc
// @Summary Get user credit account
// @Description Get energy credit account with full transaction history for a B2C user
// @Tags b2c
// @Accept json
// @Produce json
// @Param id path int true "User ID"
// @Success 200 {object} models.EnergyCreditAccount
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /b2c/users/{id}/credits [get]
func GetUserCredits(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
		return
	}

	var account models.EnergyCreditAccount
	if err := database.DB.Preload("User").Preload("Transactions").Where("user_id = ?", id).First(&account).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Credit account not found"})
		return
	}
	c.JSON(http.StatusOK, account)
}

// TransferCredits godoc
// @Summary Transfer credits
// @Description Transfer energy credits from one account to another (e.g., to family members)
// @Tags b2c
// @Accept json
// @Produce json
// @Param transfer body TransferCreditsRequest true "Transfer details"
// @Success 200 {object} map[string]interface{}
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /b2c/credits/transfer [post]
func TransferCredits(c *gin.Context) {
	var req TransferCreditsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Get source account
	var fromAccount models.EnergyCreditAccount
	if err := database.DB.First(&fromAccount, "id = ?", req.FromAccountID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Source account not found"})
		return
	}

	// Check sufficient balance
	if fromAccount.CurrentBalance < req.Amount {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Insufficient credit balance"})
		return
	}

	// Get destination account
	var toAccount models.EnergyCreditAccount
	if err := database.DB.First(&toAccount, "id = ?", req.ToAccountID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Destination account not found"})
		return
	}

	// Perform transfer using transaction
	tx := database.DB.Begin()

	// Debit from source
	tx.Model(&fromAccount).Update("current_balance", fromAccount.CurrentBalance-req.Amount)
	debitTx := models.EnergyCreditTransaction{
		AccountID:             req.FromAccountID,
		CreditAmount:          -req.Amount,
		TransactionType:       "transfer",
		CounterpartyAccountID: req.ToAccountID,
		Description:           fmt.Sprintf("Transfer to %s: %s", req.ToAccountID, req.Description),
	}
	tx.Create(&debitTx)

	// Credit to destination
	tx.Model(&toAccount).Update("current_balance", toAccount.CurrentBalance+req.Amount)
	creditTx := models.EnergyCreditTransaction{
		AccountID:             req.ToAccountID,
		CreditAmount:          req.Amount,
		TransactionType:       "transfer",
		CounterpartyAccountID: req.FromAccountID,
		Description:           fmt.Sprintf("Transfer from %s: %s", req.FromAccountID, req.Description),
	}
	tx.Create(&creditTx)

	if err := tx.Commit().Error; err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Transfer failed"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message":      "Credits transferred successfully",
		"amount":       req.Amount,
		"from_balance": fromAccount.CurrentBalance - req.Amount,
		"to_balance":   toAccount.CurrentBalance + req.Amount,
	})
}

// SellCredits godoc
// @Summary Sell credits
// @Description Sell energy credits and convert them to monetary value
// @Tags b2c
// @Accept json
// @Produce json
// @Param sell body SellCreditsRequest true "Sell details"
// @Success 200 {object} map[string]interface{}
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /b2c/credits/sell [post]
func SellCredits(c *gin.Context) {
	var req SellCreditsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var account models.EnergyCreditAccount
	if err := database.DB.First(&account, "id = ?", req.AccountID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Account not found"})
		return
	}

	if account.CurrentBalance < req.Amount {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Insufficient credit balance"})
		return
	}

	// Deduct credits
	database.DB.Model(&account).Update("current_balance", account.CurrentBalance-req.Amount)

	// Record sell transaction
	sellTx := models.EnergyCreditTransaction{
		AccountID:       req.AccountID,
		CreditAmount:    -req.Amount,
		TransactionType: "sell",
		Description:     fmt.Sprintf("Credits sold: %s", req.Description),
	}
	database.DB.Create(&sellTx)

	// Calculate monetary value (1 credit = ₹1.5)
	monetaryValue := req.Amount * 1.5

	c.JSON(http.StatusOK, gin.H{
		"message":        "Credits sold successfully",
		"credits_sold":   req.Amount,
		"monetary_value": monetaryValue,
		"currency":       "INR",
		"new_balance":    account.CurrentBalance - req.Amount,
	})
}

// EarnCredits godoc
// @Summary Earn credits from a session
// @Description Earn ONDC-style credits from a charging or V2G session
// @Tags b2c
// @Accept json
// @Produce json
// @Param earn body EarnCreditsRequest true "Earn details"
// @Success 200 {object} map[string]interface{}
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /b2c/credits/earn [post]
func EarnCredits(c *gin.Context) {
	var req EarnCreditsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var account models.EnergyCreditAccount
	if err := database.DB.First(&account, "id = ?", req.AccountID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Account not found"})
		return
	}

	// Credit the account
	database.DB.Model(&account).Update("current_balance", account.CurrentBalance+req.Amount)

	earnTx := models.EnergyCreditTransaction{
		AccountID:          req.AccountID,
		ReferenceSessionID: req.SessionID,
		CreditAmount:       req.Amount,
		TransactionType:    req.Type,
		Description:        fmt.Sprintf("Credits earned from session %s", req.SessionID),
	}
	database.DB.Create(&earnTx)

	c.JSON(http.StatusOK, gin.H{
		"message":        "Credits earned successfully",
		"credits_earned": req.Amount,
		"type":           req.Type,
		"new_balance":    account.CurrentBalance + req.Amount,
	})
}
