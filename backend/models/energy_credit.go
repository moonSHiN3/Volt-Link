package models

import "time"

type EnergyCreditAccount struct {
	ID             string    `json:"id" gorm:"primaryKey;type:text"`
	UserID         int64     `json:"user_id" gorm:"not null"`
	CurrentBalance float64   `json:"current_balance" gorm:"type:numeric;default:0"`
	UpdatedAt      time.Time `json:"updated_at" gorm:"autoUpdateTime"`

	User         User                      `json:"user,omitempty" gorm:"foreignKey:UserID"`
	Transactions []EnergyCreditTransaction `json:"transactions,omitempty" gorm:"foreignKey:AccountID"`
}

type EnergyCreditTransaction struct {
	ID                    int64     `json:"id" gorm:"primaryKey;autoIncrement"`
	AccountID             string    `json:"account_id" gorm:"type:text;not null"`
	ReferenceSessionID    string    `json:"reference_session_id" gorm:"type:text"`
	CreditAmount          float64   `json:"credit_amount" gorm:"type:numeric"`
	TransactionType       string    `json:"transaction_type" gorm:"type:text"` // energy_credit, v2g_credit, battery_credit, green_credit, transfer, sell
	CounterpartyAccountID string    `json:"counterparty_account_id" gorm:"type:text"`
	Description           string    `json:"description" gorm:"type:text"`
	CreatedAt             time.Time `json:"created_at" gorm:"autoCreateTime"`

	Account          EnergyCreditAccount `json:"account,omitempty" gorm:"foreignKey:AccountID"`
	ReferenceSession *Session            `json:"reference_session,omitempty" gorm:"foreignKey:ReferenceSessionID"`
}
