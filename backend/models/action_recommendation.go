package models

import (
	"time"
)

type ActionRecommendation struct {
	ID          string    `json:"id" gorm:"primaryKey;type:text"`
	FleetID     string    `json:"fleet_id" gorm:"type:text;not null;index"`
	VehicleID   *string   `json:"vehicle_id" gorm:"type:text;index"`  // Optional, if the action is specific to a vehicle
	Priority    string    `json:"priority" gorm:"type:text;not null"` // 'urgent', 'today', 'normal'
	Type        string    `json:"type" gorm:"type:text;not null"`
	Title       string    `json:"title" gorm:"type:text;not null"`
	Description string    `json:"description" gorm:"type:text"`
	ContextData string    `json:"context_data" gorm:"type:text"`
	Status      string    `json:"status" gorm:"type:text;default:'pending'"` // 'pending', 'completed', 'dismissed'
	CreatedAt   time.Time `json:"created_at" gorm:"autoCreateTime"`
	UpdatedAt   time.Time `json:"updated_at" gorm:"autoUpdateTime"`

	// Relationships
	Fleet   *Fleet   `json:"fleet,omitempty" gorm:"foreignKey:FleetID"`
	Vehicle *Vehicle `json:"vehicle,omitempty" gorm:"foreignKey:VehicleID"`
}
