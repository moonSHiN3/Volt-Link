package models

import "time"

type CPOConsumption struct {
	ID              int64     `json:"id" gorm:"primaryKey;autoIncrement"`
	CPOLocationID   int64     `json:"cpo_location_id" gorm:"not null;index:idx_cpo_consumption_station"`
	Date            time.Time `json:"date" gorm:"index:idx_cpo_consumption_date"`
	ConsumptionRate float64   `json:"consumption_rate" gorm:"type:numeric"`
	NetConsumption  float64   `json:"net_consumption" gorm:"type:numeric"`
	ACConsumption   float64   `json:"ac_consumption" gorm:"type:numeric"`
	DCConsumption   float64   `json:"dc_consumption" gorm:"type:numeric"`
	EnergySourceID  string    `json:"energy_source_id" gorm:"type:text"`

	CPOLocation  CPOLocation   `json:"cpo_location,omitempty" gorm:"foreignKey:CPOLocationID"`
	EnergySource *EnergySource `json:"energy_source,omitempty" gorm:"foreignKey:EnergySourceID"`
}
