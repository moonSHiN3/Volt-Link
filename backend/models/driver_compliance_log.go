package models

import "time"

type DriverComplianceLog struct {
	ID               int64     `json:"id" gorm:"primaryKey;autoIncrement"`
	UserID           int64     `json:"user_id" gorm:"not null"`
	VehicleID        string    `json:"vehicle_id" gorm:"type:text"`
	RecommendationID string    `json:"recommendation_id" gorm:"type:text"`
	CostDifference   float64   `json:"cost_difference" gorm:"type:numeric"`
	ComplianceStatus string    `json:"compliance_status" gorm:"type:text"`
	Reason           string    `json:"reason" gorm:"type:text"`
	CreatedAt        time.Time `json:"created_at" gorm:"autoCreateTime"`

	User           User              `json:"user,omitempty" gorm:"foreignKey:UserID"`
	Vehicle        *Vehicle          `json:"vehicle,omitempty" gorm:"foreignKey:VehicleID"`
	Recommendation *AIRecommendation `json:"recommendation,omitempty" gorm:"foreignKey:RecommendationID"`
}
