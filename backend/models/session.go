package models

import "time"

type Session struct {
        ID          string     `json:"id" gorm:"primaryKey;type:text"`
        BookingID   string     `json:"booking_id" gorm:"type:text"`
        ConnectorID string     `json:"connector_id" gorm:"type:text"`
        UserID      int64      `json:"user_id" gorm:"not null"`
        FleetID     string     `json:"fleet_id" gorm:"type:text"`
        StartTime   time.Time  `json:"start_time"`
        EndTime     *time.Time `json:"end_time"`
        Kwh         float64    `json:"kwh" gorm:"type:numeric"`
        TotalCost   float64    `json:"total_cost" gorm:"type:numeric"`
        SessionType string     `json:"session_type" gorm:"type:text;default:'CHARGING'"`
        Status      string     `json:"status" gorm:"type:text;default:'active'"`

        Booking   *Booking   `json:"booking,omitempty" gorm:"foreignKey:BookingID;constraint:OnDelete:SET NULL"`
        Connector *Connector `json:"connector,omitempty" gorm:"foreignKey:ConnectorID"`
        User      User       `json:"user,omitempty" gorm:"foreignKey:UserID"`
}
