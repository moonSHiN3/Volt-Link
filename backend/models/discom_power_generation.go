package models

import "time"

type DiscomPowerGeneration struct {
	ID             int64     `json:"id" gorm:"primaryKey;autoIncrement"`
	Date           time.Time `json:"date"`
	EnergySourceID string    `json:"energy_source_id" gorm:"type:text;not null"`
	GenerationKw   float64   `json:"generation_kw" gorm:"type:numeric"`
	TimeToGridMins int       `json:"time_to_grid_mins"`
	CreatedAt      time.Time `json:"created_at" gorm:"autoCreateTime"`

	EnergySource EnergySource `json:"energy_source,omitempty" gorm:"foreignKey:EnergySourceID"`
}
