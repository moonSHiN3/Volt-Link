package models

import "time"

type Booking struct {
	ID                 string     `json:"id" gorm:"primaryKey;type:text"`
	UserID             int64      `json:"user_id" gorm:"not null"`
	VehicleID          uint       `json:"vehicle_id" gorm:"not null"`
	ConnectorID        string     `json:"connector_id" gorm:"type:text;not null"`
	StationName        string     `json:"station_name" gorm:"type:text"`
	BookingTime        time.Time  `json:"booking_time"`
	Status             string     `json:"status" gorm:"type:text;default:'pending'"`
	CancelledAt        *time.Time `json:"cancelled_at"`
	MissedAt           *time.Time `json:"missed_at"`
	PenaltyAmount      float64    `json:"penalty_amount" gorm:"type:numeric;default:0"`
	CancellationReason string     `json:"cancellation_reason" gorm:"type:text"`

	User      User      `json:"user,omitempty" gorm:"foreignKey:UserID"`
	Vehicle   Vehicle   `json:"vehicle,omitempty" gorm:"foreignKey:VehicleID"`
	Connector Connector `json:"connector,omitempty" gorm:"foreignKey:ConnectorID"`
	Session   *Session  `json:"session,omitempty" gorm:"foreignKey:BookingID;constraint:OnDelete:SET NULL"`
}
