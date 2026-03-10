package handlers

import (
	"encoding/csv"
	"fmt"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

const defaultCreditToINR = 1.5

// FleetBalanceRow is one row for fleet-wise balance listing.
type FleetBalanceRow struct {
	FleetID          string  `json:"fleet_id"`
	FleetName        string  `json:"fleet_name"`
	CurrentBalance   float64 `json:"current_balance"`
	AvailableBalance float64 `json:"available_balance"`
}

// GetAllFleetCreditBalances returns credit balance for all fleets (for fleet manager with multiple fleets).
// @Summary All fleet credit balances
// @Tags fleet-credits
// @Success 200 {array} FleetBalanceRow
// @Router /credits/fleet-balances [get]
func GetAllFleetCreditBalances(c *gin.Context) {
	var fleets []models.Fleet
	if err := database.DB.Find(&fleets).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	out := make([]FleetBalanceRow, 0, len(fleets))
	for _, f := range fleets {
		var acc models.FleetCreditAccount
		err := database.DB.FirstOrCreate(&acc, models.FleetCreditAccount{FleetID: f.ID}).Error
		if err != nil {
			acc = models.FleetCreditAccount{FleetID: f.ID, CurrentBalance: 0, AvailableBalance: 0}
		}
		out = append(out, FleetBalanceRow{
			FleetID:          f.ID,
			FleetName:        f.Name,
			CurrentBalance:   acc.CurrentBalance,
			AvailableBalance: acc.AvailableBalance,
		})
	}
	c.JSON(http.StatusOK, out)
}

// ensureFleetCreditAccount gets or creates a FleetCreditAccount for the fleet.
func ensureFleetCreditAccount(fleetID string) (*models.FleetCreditAccount, error) {
	var acc models.FleetCreditAccount
	err := database.DB.FirstOrCreate(&acc, models.FleetCreditAccount{FleetID: fleetID}).Error
	return &acc, err
}

// GetCreditsOverview returns dashboard KPIs: balance, earned, used, liquidity.
// @Summary Fleet credits overview
// @Tags fleet-credits
// @Param id path string true "Fleet ID"
// @Success 200 {object} map[string]interface{}
// @Router /fleets/{id}/credits/overview [get]
func GetCreditsOverview(c *gin.Context) {
	fleetID := c.Param("id")
	acc, err := ensureFleetCreditAccount(fleetID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	now := time.Now()
	todayStart := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.UTC)
	weekStart := todayStart.AddDate(0, 0, -7)

	var totalEarned, todayEarned, weekEarned float64
	database.DB.Model(&models.FleetCreditLedgerEntry{}).Where("fleet_id = ? AND credit_amount > 0", fleetID).Select("COALESCE(SUM(credit_amount), 0)").Scan(&totalEarned)
	database.DB.Model(&models.FleetCreditLedgerEntry{}).Where("fleet_id = ? AND credit_amount > 0 AND created_at >= ?", fleetID, todayStart).Select("COALESCE(SUM(credit_amount), 0)").Scan(&todayEarned)
	database.DB.Model(&models.FleetCreditLedgerEntry{}).Where("fleet_id = ? AND credit_amount > 0 AND created_at >= ?", fleetID, weekStart).Select("COALESCE(SUM(credit_amount), 0)").Scan(&weekEarned)

	var totalUsed float64
	database.DB.Model(&models.FleetCreditLedgerEntry{}).Where("fleet_id = ? AND debit_amount > 0", fleetID).Select("COALESCE(SUM(debit_amount), 0)").Scan(&totalUsed)

	c.JSON(http.StatusOK, gin.H{
		"current_balance":    acc.CurrentBalance,
		"available_balance":   acc.AvailableBalance,
		"pending_balance":     acc.PendingBalance,
		"total_credits_earned": totalEarned,
		"total_credits_used":   totalUsed,
		"credits_earned_today": todayEarned,
		"credits_earned_week": weekEarned,
		"liquidity_usable":    acc.AvailableBalance,
		"liquidity_pending":   acc.PendingBalance,
	})
}

// FleetEarnCreditsRequest body for recording earned credits (e.g. from CPO/session).
type FleetEarnCreditsRequest struct {
	SessionID   string  `json:"session_id" binding:"required"`
	Amount      float64 `json:"amount" binding:"required,gt=0"`
	CPOID       string  `json:"cpo_id"`
	Description string  `json:"description"`
}

// FleetCreditsEarn records credits earned from a charging session (ONDC/CPO).
// @Summary Record credits earned
// @Tags fleet-credits
// @Param id path string true "Fleet ID"
// @Success 200 {object} map[string]interface{}
// @Router /fleets/{id}/credits/earn [post]
func FleetCreditsEarn(c *gin.Context) {
	fleetID := c.Param("id")
	var req FleetEarnCreditsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	acc, err := ensureFleetCreditAccount(fleetID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	orderID := fmt.Sprintf("EARN-%d", time.Now().UnixNano())
	counterparty := req.CPOID
	if counterparty == "" {
		counterparty = "CPO"
	}
	entry := models.FleetCreditLedgerEntry{
		FleetID:             fleetID,
		OrderID:             orderID,
		Counterparty:       counterparty,
		CreditAmount:       req.Amount,
		TransactionType:    "earn",
		ReferenceSessionID: req.SessionID,
		Description:        req.Description,
	}
	if err := database.DB.Create(&entry).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	newBal := acc.CurrentBalance + req.Amount
	newAvail := acc.AvailableBalance + req.Amount
	database.DB.Model(acc).Updates(map[string]interface{}{
		"current_balance":   newBal,
		"available_balance": newAvail,
	})
	c.JSON(http.StatusOK, gin.H{
		"message":   "Credits recorded",
		"amount":    req.Amount,
		"order_id":  orderID,
		"new_balance": newBal,
	})
}

// GetCreditsEarnings returns time-series for chart + KPIs (today, week, total).
// @Summary Fleet credits earnings
// @Tags fleet-credits
// @Param id path string true "Fleet ID"
// @Param start_date query string false "Start (YYYY-MM-DD)"
// @Param end_date query string false "End (YYYY-MM-DD)"
// @Success 200 {object} map[string]interface{}
// @Router /fleets/{id}/credits/earnings [get]
func GetCreditsEarnings(c *gin.Context) {
	fleetID := c.Param("id")
	_, err := ensureFleetCreditAccount(fleetID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	now := time.Now()
	endDate := now
	startDate := now.AddDate(0, 0, -30)
	if s := c.Query("start_date"); s != "" {
		if t, e := time.Parse("2006-01-02", s); e == nil {
			startDate = t
		}
	}
	if e := c.Query("end_date"); e != "" {
		if t, err := time.Parse("2006-01-02", e); err == nil {
			endDate = t
		}
	}

	todayStart := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.UTC)
	weekStart := todayStart.AddDate(0, 0, -7)

	var todayEarned, weekEarned, totalEarned float64
	database.DB.Model(&models.FleetCreditLedgerEntry{}).Where("fleet_id = ? AND transaction_type = ? AND credit_amount > 0 AND created_at >= ?", fleetID, "earn", todayStart).Select("COALESCE(SUM(credit_amount), 0)").Scan(&todayEarned)
	database.DB.Model(&models.FleetCreditLedgerEntry{}).Where("fleet_id = ? AND transaction_type = ? AND credit_amount > 0 AND created_at >= ?", fleetID, "earn", weekStart).Select("COALESCE(SUM(credit_amount), 0)").Scan(&weekEarned)
	database.DB.Model(&models.FleetCreditLedgerEntry{}).Where("fleet_id = ? AND transaction_type = ? AND credit_amount > 0", fleetID, "earn").Select("COALESCE(SUM(credit_amount), 0)").Scan(&totalEarned)

	type dailyRow struct {
		Date   string  `json:"date"`
		Amount float64 `json:"amount"`
	}
	var series []dailyRow
	database.DB.Model(&models.FleetCreditLedgerEntry{}).
		Select("DATE(created_at) as date, COALESCE(SUM(credit_amount), 0) as amount").
		Where("fleet_id = ? AND transaction_type = ? AND created_at >= ? AND created_at <= ?", fleetID, "earn", startDate, endDate).
		Group("DATE(created_at)").
		Order("date").
		Scan(&series)

	c.JSON(http.StatusOK, gin.H{
		"credits_earned_today": todayEarned,
		"credits_earned_week":  weekEarned,
		"total_earned":         totalEarned,
		"series":               series,
	})
}

// GetSessionCredits returns per-session credits (session ID, timestamp, CPO/station, vehicle, credits).
// @Summary Fleet session credits
// @Tags fleet-credits
// @Param id path string true "Fleet ID"
// @Param vehicle_id query string false "Vehicle ID"
// @Param station query string false "Station name filter"
// @Param from query string false "From date YYYY-MM-DD"
// @Param to query string false "To date YYYY-MM-DD"
// @Success 200 {object} PaginatedResponse
// @Router /fleets/{id}/credits/sessions [get]
func GetSessionCredits(c *gin.Context) {
	fleetID := c.Param("id")
	query := database.DB.Model(&models.Session{}).Preload("Vehicle").Where("fleet_id = ?", fleetID).Where("credits_earned > 0")

	if v := c.Query("vehicle_id"); v != "" {
		query = query.Where("vehicle_id = ?", v)
	}
	if s := c.Query("station"); s != "" {
		query = query.Where("station_name ILIKE ?", "%"+s+"%")
	}
	if from := c.Query("from"); from != "" {
		query = query.Where("start_time >= ?", from)
	}
	if to := c.Query("to"); to != "" {
		query = query.Where("start_time <= ?", to+" 23:59:59")
	}
	query = query.Order("start_time DESC")

	var sessions []models.Session
	resp, err := Paginate(query, ParsePagination(c), &sessions)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, resp)
}

// GetCreditsBalance returns current balance and historical balance trend.
// @Summary Fleet credit balance and trend
// @Tags fleet-credits
// @Param id path string true "Fleet ID"
// @Param days query int false "Days for trend" default(30)
// @Success 200 {object} map[string]interface{}
// @Router /fleets/{id}/credits/balance [get]
func GetCreditsBalance(c *gin.Context) {
	fleetID := c.Param("id")
	acc, err := ensureFleetCreditAccount(fleetID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	days := 30
	if d := c.Query("days"); d != "" {
		if v, e := strconv.Atoi(d); e == nil && v > 0 && v <= 365 {
			days = v
		}
	}
	start := time.Now().AddDate(0, 0, -days)

	type point struct {
		Date    string  `json:"date"`
		Balance float64 `json:"balance"`
	}
	var trend []point
	var daily []struct {
		Date   string  `json:"date"`
		Net    float64 `json:"net"`
	}
	database.DB.Model(&models.FleetCreditLedgerEntry{}).
		Select("DATE(created_at) as date, COALESCE(SUM(credit_amount), 0) - COALESCE(SUM(debit_amount), 0) as net").
		Where("fleet_id = ? AND created_at >= ?", fleetID, start).
		Group("DATE(created_at)").
		Order("date").
		Scan(&daily)
	running := 0.0
	for _, d := range daily {
		running += d.Net
		trend = append(trend, point{Date: d.Date, Balance: running})
	}

	c.JSON(http.StatusOK, gin.H{
		"current_balance":  acc.CurrentBalance,
		"available_balance": acc.AvailableBalance,
		"pending_balance":   acc.PendingBalance,
		"trend":            trend,
	})
}

// ApplyCreditsRequest body for applying credits.
type ApplyCreditsRequest struct {
	Amount       float64 `json:"amount" binding:"required,gt=0"`
	SessionID    string  `json:"session_id"`
	RechargeRef  string  `json:"recharge_ref"`
	BusinessRule string  `json:"business_rule"`
}

// ApplyCredits applies credits to a recharge/session.
// @Summary Apply credits to recharge
// @Tags fleet-credits
// @Param id path string true "Fleet ID"
// @Success 200 {object} map[string]interface{}
// @Router /fleets/{id}/credits/apply [post]
func ApplyCredits(c *gin.Context) {
	fleetID := c.Param("id")
	var req ApplyCreditsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	acc, err := ensureFleetCreditAccount(fleetID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	if acc.AvailableBalance < req.Amount {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Insufficient available balance"})
		return
	}

	orderID := fmt.Sprintf("APPLY-%d", time.Now().UnixNano())
	entry := models.FleetCreditLedgerEntry{
		FleetID:             fleetID,
		OrderID:             orderID,
		Counterparty:        "recharge",
		DebitAmount:         req.Amount,
		TransactionType:     "apply",
		ReferenceSessionID:  req.SessionID,
		Description:         fmt.Sprintf("Applied to %s (rule: %s)", req.RechargeRef, req.BusinessRule),
	}
	if err := database.DB.Create(&entry).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	app := models.FleetCreditApplication{
		FleetID:       fleetID,
		SessionID:     req.SessionID,
		RechargeRef:   req.RechargeRef,
		Amount:        req.Amount,
		BusinessRule:  req.BusinessRule,
		LedgerEntryID: entry.ID,
	}
	database.DB.Create(&app)

	newBal := acc.CurrentBalance - req.Amount
	newAvail := acc.AvailableBalance - req.Amount
	database.DB.Model(acc).Updates(map[string]interface{}{
		"current_balance":   newBal,
		"available_balance":  newAvail,
	})

	c.JSON(http.StatusOK, gin.H{
		"message":       "Credits applied",
		"amount":         req.Amount,
		"new_balance":   newBal,
		"ledger_entry_id": entry.ID,
	})
}

// GetCreditApplications returns applied credits history.
// @Summary List credit applications
// @Tags fleet-credits
// @Param id path string true "Fleet ID"
// @Success 200 {object} PaginatedResponse
// @Router /fleets/{id}/credits/applications [get]
func GetCreditApplications(c *gin.Context) {
	fleetID := c.Param("id")
	var list []models.FleetCreditApplication
	query := database.DB.Model(&models.FleetCreditApplication{}).Where("fleet_id = ?", fleetID).Order("created_at DESC")
	resp, err := Paginate(query, ParsePagination(c), &list)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, resp)
}

// FleetTransferCreditsRequest body for fleet credit transfer.
type FleetTransferCreditsRequest struct {
	ToFleetID     string  `json:"to_fleet_id" binding:"required"`
	FromVehicleID *uint   `json:"from_vehicle_id"`
	ToVehicleID   *uint   `json:"to_vehicle_id"`
	Amount        float64 `json:"amount" binding:"required,gt=0"`
	Description   string  `json:"description"`
}

// FleetCreditsTransfer transfers credits to another fleet (or vehicle).
// @Summary Transfer credits
// @Tags fleet-credits
// @Param id path string true "Fleet ID"
// @Success 200 {object} map[string]interface{}
// @Router /fleets/{id}/credits/transfer [post]
func FleetCreditsTransfer(c *gin.Context) {
	fromFleetID := c.Param("id")
	var req FleetTransferCreditsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if fromFleetID == req.ToFleetID {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Cannot transfer to same fleet"})
		return
	}

	fromAcc, err := ensureFleetCreditAccount(fromFleetID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	toAcc, err := ensureFleetCreditAccount(req.ToFleetID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	if fromAcc.AvailableBalance < req.Amount {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Insufficient available balance"})
		return
	}

	orderID := fmt.Sprintf("TRF-%d", time.Now().UnixNano())
	err = database.DB.Transaction(func(tx *gorm.DB) error {
		// Debit from source
		e1 := models.FleetCreditLedgerEntry{
			FleetID:         fromFleetID,
			OrderID:         orderID,
			Counterparty:    req.ToFleetID,
			DebitAmount:     req.Amount,
			TransactionType: "transfer_out",
			Description:     req.Description,
		}
		if err := tx.Create(&e1).Error; err != nil {
			return err
		}
		// Credit to destination
		e2 := models.FleetCreditLedgerEntry{
			FleetID:         req.ToFleetID,
			OrderID:         orderID,
			Counterparty:    fromFleetID,
			CreditAmount:    req.Amount,
			TransactionType: "transfer_in",
			Description:     req.Description,
		}
		if err := tx.Create(&e2).Error; err != nil {
			return err
		}
		tr := models.FleetCreditTransfer{
			FromFleetID:   fromFleetID,
			ToFleetID:     req.ToFleetID,
			FromVehicleID: req.FromVehicleID,
			ToVehicleID:   req.ToVehicleID,
			Amount:        req.Amount,
			Status:        "completed",
			LedgerEntryID:  e1.ID,
			Description:   req.Description,
		}
		completed := time.Now()
		tr.CompletedAt = &completed
		if err := tx.Create(&tr).Error; err != nil {
			return err
		}
		tx.Model(fromAcc).Updates(map[string]interface{}{
			"current_balance":   fromAcc.CurrentBalance - req.Amount,
			"available_balance":  fromAcc.AvailableBalance - req.Amount,
		})
		tx.Model(toAcc).Updates(map[string]interface{}{
			"current_balance":   toAcc.CurrentBalance + req.Amount,
			"available_balance":  toAcc.AvailableBalance + req.Amount,
		})
		return nil
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"message":   "Transfer completed",
		"order_id":  orderID,
		"amount":    req.Amount,
		"to_fleet_id": req.ToFleetID,
	})
}

// GetCreditTransfers returns list of transfers.
// @Summary List credit transfers
// @Tags fleet-credits
// @Param id path string true "Fleet ID"
// @Success 200 {object} PaginatedResponse
// @Router /fleets/{id}/credits/transfers [get]
func GetCreditTransfers(c *gin.Context) {
	fleetID := c.Param("id")
	var list []models.FleetCreditTransfer
	query := database.DB.Model(&models.FleetCreditTransfer{}).Where("from_fleet_id = ? OR to_fleet_id = ?", fleetID, fleetID).Order("created_at DESC")
	resp, err := Paginate(query, ParsePagination(c), &list)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, resp)
}

// FleetSellCreditsRequest body for selling credits.
type FleetSellCreditsRequest struct {
	Amount      float64 `json:"amount" binding:"required,gt=0"`
	Description string  `json:"description"`
}

// FleetCreditsSell sells credits to marketplace.
// @Summary Sell credits
// @Tags fleet-credits
// @Param id path string true "Fleet ID"
// @Success 200 {object} map[string]interface{}
// @Router /fleets/{id}/credits/sell [post]
func FleetCreditsSell(c *gin.Context) {
	fleetID := c.Param("id")
	var req FleetSellCreditsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	acc, err := ensureFleetCreditAccount(fleetID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	if acc.AvailableBalance < req.Amount {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Insufficient available balance"})
		return
	}

	rate := getCreditsMarketRate()
	orderID := fmt.Sprintf("SELL-%d", time.Now().UnixNano())
	entry := models.FleetCreditLedgerEntry{
		FleetID:            fleetID,
		OrderID:            orderID,
		Counterparty:       "marketplace",
		DebitAmount:        req.Amount,
		TransactionType:    "sell",
		Description:        req.Description,
	}
	database.DB.Create(&entry)
	newBal := acc.CurrentBalance - req.Amount
	newAvail := acc.AvailableBalance - req.Amount
	database.DB.Model(acc).Updates(map[string]interface{}{
		"current_balance":   newBal,
		"available_balance":  newAvail,
	})

	revenue := req.Amount * rate
	c.JSON(http.StatusOK, gin.H{
		"message":         "Credits sold",
		"credits_sold":    req.Amount,
		"monetary_value":  revenue,
		"currency":        "INR",
		"rate_per_credit": rate,
		"order_id":        orderID,
		"new_balance":     newBal,
	})
}

// GetCreditsMarketRate returns current market rate (INR per credit).
// @Summary Get market rate
// @Tags fleet-credits
// @Success 200 {object} map[string]interface{}
// @Router /fleets/{id}/credits/market-rate [get]
func GetCreditsMarketRate(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"rate_per_credit": getCreditsMarketRate(),
		"currency":        "INR",
	})
}

func getCreditsMarketRate() float64 {
	return defaultCreditToINR
}

// GetCreditsLedger returns ONDC-style ledger (order_id, counterparty, amount, type, date).
// @Summary Fleet credits ledger
// @Tags fleet-credits
// @Param id path string true "Fleet ID"
// @Param type query string false "Transaction type filter"
// @Param from query string false "From date"
// @Param to query string false "To date"
// @Success 200 {object} PaginatedResponse
// @Router /fleets/{id}/credits/ledger [get]
func GetCreditsLedger(c *gin.Context) {
	fleetID := c.Param("id")
	query := database.DB.Model(&models.FleetCreditLedgerEntry{}).Where("fleet_id = ?", fleetID)
	if t := c.Query("type"); t != "" {
		query = query.Where("transaction_type = ?", t)
	}
	if from := c.Query("from"); from != "" {
		query = query.Where("created_at >= ?", from)
	}
	if to := c.Query("to"); to != "" {
		query = query.Where("created_at <= ?", to+" 23:59:59")
	}
	query = query.Order("created_at DESC")

	var list []models.FleetCreditLedgerEntry
	resp, err := Paginate(query, ParsePagination(c), &list)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, resp)
}

// ExportLedgerCSV exports ledger as CSV.
// @Summary Export ledger CSV
// @Tags fleet-credits
// @Param id path string true "Fleet ID"
// @Param from query string false "From date"
// @Param to query string false "To date"
// @Router /fleets/{id}/credits/ledger/export [get]
func ExportLedgerCSV(c *gin.Context) {
	fleetID := c.Param("id")
	query := database.DB.Model(&models.FleetCreditLedgerEntry{}).Where("fleet_id = ?", fleetID)
	if from := c.Query("from"); from != "" {
		query = query.Where("created_at >= ?", from)
	}
	if to := c.Query("to"); to != "" {
		query = query.Where("created_at <= ?", to+" 23:59:59")
	}
	query = query.Order("created_at ASC")

	var list []models.FleetCreditLedgerEntry
	if err := query.Find(&list).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.Header("Content-Type", "text/csv")
	c.Header("Content-Disposition", fmt.Sprintf("attachment; filename=fleet-%s-credits-ledger.csv", fleetID))
	w := csv.NewWriter(c.Writer)
	_ = w.Write([]string{"date", "order_id", "counterparty", "transaction_type", "credit_amount", "debit_amount", "reference_session_id", "description"})
	for _, e := range list {
		_ = w.Write([]string{
			e.CreatedAt.Format(time.RFC3339),
			e.OrderID,
			e.Counterparty,
			e.TransactionType,
			strconv.FormatFloat(e.CreditAmount, 'f', 2, 64),
			strconv.FormatFloat(e.DebitAmount, 'f', 2, 64),
			e.ReferenceSessionID,
			e.Description,
		})
	}
	w.Flush()
}
