package models

import "time"

type Session struct {
	ID                  string     `json:"id" gorm:"primaryKey;type:text"`
	BookingID           string     `json:"booking_id" gorm:"type:text"`
	ConnectorID         string     `json:"connector_id" gorm:"type:text"`
	UserID              int64      `json:"user_id" gorm:"not null"`
	FleetID             string     `json:"fleet_id" gorm:"type:text"`
	StartTime           time.Time  `json:"start_time"`
	EndTime             *time.Time `json:"end_time"`
	Kwh                 float64    `json:"kwh" gorm:"type:numeric"`
	TotalCost           float64    `json:"total_cost" gorm:"type:numeric"`
	StationName         string     `json:"station_name" gorm:"type:text"`
	VehicleID           uint       `json:"vehicle_id"`
	StartSoc            int        `json:"start_soc" gorm:"type:integer"`
	CurrentSoc          int        `json:"current_soc" gorm:"type:integer"`
	ChargingRateKw      float64    `json:"charging_rate_kw" gorm:"type:numeric"`
	EstimatedCompletion string     `json:"estimated_completion" gorm:"type:text"`
	SessionType         string     `json:"session_type" gorm:"type:text;default:'CHARGING'"` // CHARGING or V2G
	Status              string     `json:"status" gorm:"type:text;default:'active'"`
	CarbonSavedKg       float64    `json:"carbon_saved_kg" gorm:"type:numeric;default:0"`
	CreditsEarned       float64    `json:"credits_earned" gorm:"type:numeric;default:0"` // ONDC credits from CPO for this session

	Vehicle   *Vehicle   `json:"vehicle,omitempty" gorm:"foreignKey:VehicleID"`
	Booking   *Booking   `json:"booking,omitempty" gorm:"foreignKey:BookingID;constraint:OnDelete:SET NULL"`
	Connector *Connector `json:"connector,omitempty" gorm:"foreignKey:ConnectorID"`
	User      User       `json:"user,omitempty" gorm:"foreignKey:UserID"`
}
