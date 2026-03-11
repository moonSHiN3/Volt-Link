package models

import "time"

// EnergyCreditAccount represents a user's energy credit account (1:1 with User).
type EnergyCreditAccount struct {
	ID             int64     `json:"id" gorm:"primaryKey;autoIncrement"`
	UserID         int64     `json:"user_id" gorm:"uniqueIndex;not null"`
	CurrentBalance float64   `json:"current_balance" gorm:"type:numeric;default:0"`
	CreatedAt      time.Time `json:"created_at" gorm:"autoCreateTime"`
	UpdatedAt      time.Time `json:"updated_at" gorm:"autoUpdateTime"`

	User          *User                      `json:"user,omitempty" gorm:"foreignKey:UserID"`
	LedgerEntries []EnergyCreditLedgerEntry  `json:"ledger_entries,omitempty" gorm:"foreignKey:AccountID"`
}

// EnergyCreditLedgerEntry is an append-only ledger tracking all credit/debit movements.
type EnergyCreditLedgerEntry struct {
	ID                    int64     `json:"id" gorm:"primaryKey;autoIncrement"`
	AccountID             int64     `json:"account_id" gorm:"not null;index"`
	EntryType             string    `json:"entry_type" gorm:"type:text;not null"` // credit, debit
	Amount                float64   `json:"amount" gorm:"type:numeric;not null"`
	Reason                string    `json:"reason" gorm:"type:text;not null"` // earn, transfer_in, transfer_out, adjustment
	EnergySourceID        *string   `json:"energy_source_id" gorm:"type:text;index"`
	CounterpartyAccountID *int64    `json:"counterparty_account_id" gorm:"index"`
	TransferID            *int64    `json:"transfer_id" gorm:"index"`
	Description           string    `json:"description" gorm:"type:text"`
	CreatedAt             time.Time `json:"created_at" gorm:"autoCreateTime"`

	Account             *EnergyCreditAccount  `json:"account,omitempty" gorm:"foreignKey:AccountID"`
	EnergySource        *EnergySource         `json:"energy_source,omitempty" gorm:"foreignKey:EnergySourceID"`
	CounterpartyAccount *EnergyCreditAccount  `json:"counterparty_account,omitempty" gorm:"foreignKey:CounterpartyAccountID"`
	Transfer            *EnergyCreditTransfer `json:"transfer,omitempty" gorm:"foreignKey:TransferID"`
}

// EnergyCreditTransfer records transfers between accounts for history tracking.
type EnergyCreditTransfer struct {
	ID             int64      `json:"id" gorm:"primaryKey;autoIncrement"`
	FromAccountID  int64      `json:"from_account_id" gorm:"not null;index"`
	ToAccountID    int64      `json:"to_account_id" gorm:"not null;index"`
	Amount         float64    `json:"amount" gorm:"type:numeric;not null"`
	Status         string     `json:"status" gorm:"type:text;default:'completed'"` // pending, completed, failed
	EnergySourceID *string    `json:"energy_source_id" gorm:"type:text"`
	Description    string     `json:"description" gorm:"type:text"`
	CreatedAt      time.Time  `json:"created_at" gorm:"autoCreateTime"`
	CompletedAt    *time.Time `json:"completed_at"`

	FromAccount  *EnergyCreditAccount `json:"from_account,omitempty" gorm:"foreignKey:FromAccountID"`
	ToAccount    *EnergyCreditAccount `json:"to_account,omitempty" gorm:"foreignKey:ToAccountID"`
	EnergySource *EnergySource        `json:"energy_source,omitempty" gorm:"foreignKey:EnergySourceID"`
}
