package models

import "time"

// FleetCreditAccount holds fleet-level ONDC energy credit balance.
type FleetCreditAccount struct {
	FleetID          string    `json:"fleet_id" gorm:"primaryKey;type:text"`
	CurrentBalance   float64   `json:"current_balance" gorm:"type:numeric;default:0"`
	AvailableBalance float64   `json:"available_balance" gorm:"type:numeric;default:0"` // usable for apply/transfer
	PendingBalance   float64   `json:"pending_balance" gorm:"type:numeric;default:0"`   // locked in pending transfers
	UpdatedAt        time.Time `json:"updated_at" gorm:"autoUpdateTime"`

	Fleet Fleet `json:"fleet,omitempty" gorm:"foreignKey:FleetID"`
}

// FleetCreditLedgerEntry is ONDC-style double-entry ledger (order_id, counterparty, amount, reference).
type FleetCreditLedgerEntry struct {
	ID                   int64     `json:"id" gorm:"primaryKey;autoIncrement"`
	FleetID              string    `json:"fleet_id" gorm:"type:text;not null;index"`
	OrderID              string    `json:"order_id" gorm:"type:text;index"`              // ONDC order/settlement reference
	Counterparty         string    `json:"counterparty" gorm:"type:text"`               // CPO ID, fleet ID, or "marketplace"
	CreditAmount         float64   `json:"credit_amount" gorm:"type:numeric;default:0"`  // +in
	DebitAmount         float64   `json:"debit_amount" gorm:"type:numeric;default:0"`   // -out
	TransactionType      string    `json:"transaction_type" gorm:"type:text;not null"`    // earn, transfer_in, transfer_out, apply, sell
	ReferenceSessionID   string    `json:"reference_session_id" gorm:"type:text;index"`
	ReferenceTransferID  int64     `json:"reference_transfer_id" gorm:"type:bigint"`
	Description         string    `json:"description" gorm:"type:text"`
	CreatedAt            time.Time `json:"created_at" gorm:"autoCreateTime"`

	Fleet *Fleet `json:"fleet,omitempty" gorm:"foreignKey:FleetID"`
}

// FleetCreditTransfer records transfer between fleets or vehicles.
type FleetCreditTransfer struct {
	ID             int64     `json:"id" gorm:"primaryKey;autoIncrement"`
	FromFleetID    string    `json:"from_fleet_id" gorm:"type:text;not null"`
	ToFleetID      string    `json:"to_fleet_id" gorm:"type:text;not null"`
	FromVehicleID  *uint     `json:"from_vehicle_id" gorm:"index"`
	ToVehicleID    *uint     `json:"to_vehicle_id" gorm:"index"`
	Amount         float64   `json:"amount" gorm:"type:numeric;not null"`
	Status         string    `json:"status" gorm:"type:text;default:'pending'"` // pending, completed, failed
	LedgerEntryID  int64     `json:"ledger_entry_id" gorm:"type:bigint"`
	Description    string    `json:"description" gorm:"type:text"`
	CreatedAt      time.Time `json:"created_at" gorm:"autoCreateTime"`
	CompletedAt    *time.Time `json:"completed_at"`
}

// FleetCreditApplication records credits applied to a recharge/session (business rules).
type FleetCreditApplication struct {
	ID             int64     `json:"id" gorm:"primaryKey;autoIncrement"`
	FleetID        string    `json:"fleet_id" gorm:"type:text;not null;index"`
	SessionID      string    `json:"session_id" gorm:"type:text;index"`
	RechargeRef    string    `json:"recharge_ref" gorm:"type:text"` // future recharge reference
	Amount         float64   `json:"amount" gorm:"type:numeric;not null"`
	BusinessRule   string    `json:"business_rule" gorm:"type:text"` // e.g. peak_hour_usage
	LedgerEntryID  int64     `json:"ledger_entry_id" gorm:"type:bigint"`
	CreatedAt      time.Time `json:"created_at" gorm:"autoCreateTime"`
}
