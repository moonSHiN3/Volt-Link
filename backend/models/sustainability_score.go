package models

import "time"

type SustainabilityScore struct {
	ID                int64     `json:"id" gorm:"primaryKey;autoIncrement"`
	UserID            int64     `json:"user_id" gorm:"uniqueIndex;not null"`
	GreenScore        float64   `json:"green_score" gorm:"type:numeric;default:0"` // 0-100
	CarbonSavedKg     float64   `json:"carbon_saved_kg" gorm:"type:numeric;default:0"`
	RenewablePercent  float64   `json:"renewable_percent" gorm:"type:numeric;default:0"` // % of sessions using renewable energy
	TotalSessionCount int       `json:"total_session_count" gorm:"type:integer;default:0"`
	CarbonRank        int       `json:"carbon_rank" gorm:"type:integer;default:0"` // rank among all B2C users
	UpdatedAt         time.Time `json:"updated_at" gorm:"autoUpdateTime"`

	User User `json:"user,omitempty" gorm:"foreignKey:UserID"`
}
