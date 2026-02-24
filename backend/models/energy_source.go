package models

import "time"

type EnergySource struct {
	ID              string    `json:"id" gorm:"primaryKey;type:text"`
	Name            string    `json:"name" gorm:"type:text;not null"`
	Category        string    `json:"category" gorm:"type:text"`
	CarbonIntensity float64   `json:"carbon_intensity" gorm:"type:numeric"`
	IsActive        bool      `json:"is_active" gorm:"default:true"`
	CreatedAt       time.Time `json:"created_at" gorm:"autoCreateTime"`
}
