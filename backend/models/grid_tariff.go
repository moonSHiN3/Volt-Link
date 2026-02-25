package models

import "time"

type GridTariff struct {
	ID              string     `json:"id" gorm:"primaryKey;type:text"`
	LocationID      string     `json:"location_id" gorm:"type:text;not null"`
	EnergySourceID  string     `json:"energy_source_id" gorm:"type:text"`
	BasePricePerKwh float64    `json:"base_price_per_kwh" gorm:"type:numeric"`
	Currency        string     `json:"currency" gorm:"type:text;default:'INR'"`
	StartDate       *time.Time `json:"start_date"`
	EndDate         *time.Time `json:"end_date"`
	CreatedBy       int64      `json:"created_by"`
	PeakPricePerKwh float64    `json:"peak_price_per_kwh" gorm:"type:numeric"`
	PeakStartTime   string     `json:"peak_start_time" gorm:"type:text"`
	PeakEndTime     string     `json:"peak_end_time" gorm:"type:text"`
	CreatedAt       time.Time  `json:"created_at" gorm:"autoCreateTime"`
	UpdatedAt       time.Time  `json:"updated_at" gorm:"autoUpdateTime"`

	Location              *GridLocation          `json:"location,omitempty" gorm:"foreignKey:LocationID"`
	EnergySource          *EnergySource          `json:"energy_source,omitempty" gorm:"foreignKey:EnergySourceID"`
	GridPricingChangeLogs []GridPricingChangeLog `json:"grid_pricing_change_logs,omitempty" gorm:"foreignKey:TariffID"`
}
