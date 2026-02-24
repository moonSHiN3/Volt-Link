package models

import "time"

type EVSE struct {
	ID             string    `json:"id" gorm:"primaryKey;type:text"`
	LocationID     string    `json:"location_id" gorm:"type:text;not null"`
	EnergySourceID string    `json:"energy_source_id" gorm:"type:text"`
	Status         string    `json:"status" gorm:"type:text;default:'available'"`
	UpdatedAt      time.Time `json:"updated_at" gorm:"autoUpdateTime"`

	Connectors   []Connector   `json:"connectors,omitempty" gorm:"foreignKey:EVSEID"`
	EnergySource *EnergySource `json:"energy_source,omitempty" gorm:"foreignKey:EnergySourceID"`
}
