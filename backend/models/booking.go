package models

import "time"

type Booking struct {
        ID          string    `json:"id" gorm:"primaryKey;type:text"`
        UserID      int64     `json:"user_id" gorm:"not null"`
        VehicleID   string    `json:"vehicle_id" gorm:"type:text;not null"`
        ConnectorID string    `json:"connector_id" gorm:"type:text;not null"`
        BookingTime time.Time `json:"booking_time"`
        Status      string    `json:"status" gorm:"type:text;default:'pending'"`

        User      User      `json:"user,omitempty" gorm:"foreignKey:UserID"`
        Vehicle   Vehicle   `json:"vehicle,omitempty" gorm:"foreignKey:VehicleID"`
        Connector Connector `json:"connector,omitempty" gorm:"foreignKey:ConnectorID"`
        Session   *Session  `json:"session,omitempty" gorm:"foreignKey:BookingID;constraint:OnDelete:SET NULL"`
}
