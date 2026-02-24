package models

import "time"

type Fleet struct {
	ID             string    `json:"id" gorm:"primaryKey;type:text"`
	FleetManagerID int64     `json:"fleet_manager_id" gorm:"not null"`
	Name           string    `json:"name" gorm:"type:text;not null"`
	Description    string    `json:"description" gorm:"type:text"`
	CreatedAt      time.Time `json:"created_at" gorm:"autoCreateTime"`
	UpdatedAt      time.Time `json:"updated_at" gorm:"autoUpdateTime"`

	Manager  User      `json:"manager,omitempty" gorm:"foreignKey:FleetManagerID"`
	Vehicles []Vehicle `json:"vehicles,omitempty" gorm:"foreignKey:FleetID"`
}
