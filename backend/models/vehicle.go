package models

import "time"

type Vehicle struct {
	ID                 string     `json:"id" gorm:"primaryKey;type:text"`
	FleetID            string     `json:"fleet_id" gorm:"type:text;not null"`
	VehicleIdentifier  string     `json:"vehicle_identifier" gorm:"type:text;not null"`
	BatteryCapacityKwh float64    `json:"battery_capacity_kwh" gorm:"type:numeric"`
	EfficiencyKmPerKwh float64    `json:"efficiency_km_per_kwh" gorm:"type:numeric"`
	CurrentSoc         float64    `json:"current_soc" gorm:"type:numeric"`
	Status             string     `json:"status" gorm:"type:text;default:'active'"`
	IsAvailable        bool       `json:"is_available" gorm:"default:true"`
	LastServiceDate    *time.Time `json:"last_service_date"`
	NextServiceDue     *time.Time `json:"next_service_due"`
	CreatedAt          time.Time  `json:"created_at" gorm:"autoCreateTime"`
	UpdatedAt          time.Time  `json:"updated_at" gorm:"autoUpdateTime"`

	Fleet    Fleet     `json:"fleet,omitempty" gorm:"foreignKey:FleetID"`
	Bookings []Booking `json:"bookings,omitempty" gorm:"foreignKey:VehicleID"`
}
