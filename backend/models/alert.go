package models

import "time"

type Alert struct {
	ID        string    `json:"id" gorm:"primaryKey;type:text"`
	FleetID   string    `json:"fleet_id" gorm:"type:text"`
	Type      string    `json:"type" gorm:"type:text"` // critical, warning, info
	Title     string    `json:"title" gorm:"type:text"`
	Message   string    `json:"message" gorm:"type:text"`
	VehicleID string    `json:"vehicleId,omitempty" gorm:"type:text"`
	Timestamp time.Time `json:"timestamp"`
	IsRead    bool      `json:"isRead" gorm:"default:false"`

	Fleet *Fleet `json:"-" gorm:"foreignKey:FleetID"`
}
