package models

import "time"

type Vehicle struct {
        ID                 uint       `json:"id" gorm:"primaryKey;autoIncrement"`
        FleetID            string     `json:"fleet_id" gorm:"type:text;not null"`
        LicensePlate       string     `json:"license_plate" gorm:"type:text;not null;default:'';uniqueIndex:idx_fleet_license_plate"`
        Make               string     `json:"make,omitempty" gorm:"type:text"`
        Model              string     `json:"model,omitempty" gorm:"type:text"`
        BatteryCapacityKwh float64    `json:"battery_capacity_kwh" gorm:"type:numeric"`
        EfficiencyKmPerKwh float64    `json:"efficiency_km_per_kwh" gorm:"type:numeric"`
        CurrentSoc         float64    `json:"current_soc" gorm:"type:numeric"`
        Status             string     `json:"status" gorm:"type:text;default:'active'"`
        IsAvailable        bool       `json:"is_available" gorm:"default:true"`
        Type               string     `json:"type" gorm:"type:text"`
        DriverID           *int64     `json:"driver_id" gorm:"index"` // 1-1 mapping enforced via partial unique index (idx_vehicles_driver_id_unique)
        Latitude           float64    `json:"latitude" gorm:"type:numeric"`
        Longitude          float64    `json:"longitude" gorm:"type:numeric"`
        City               string     `json:"city" gorm:"type:text"`
        Zone               string     `json:"zone" gorm:"type:text"`
        LastLocationUpdate *time.Time `json:"last_location_update"`
        LastServiceDate    *time.Time `json:"last_service_date"`
        NextServiceDue     *time.Time `json:"next_service_due"`
        CreatedAt          time.Time  `json:"created_at" gorm:"autoCreateTime"`
        UpdatedAt          time.Time  `json:"updated_at" gorm:"autoUpdateTime"`

        Fleet    *Fleet    `json:"fleet,omitempty" gorm:"foreignKey:FleetID"`
        Driver   *User     `json:"driver,omitempty" gorm:"foreignKey:DriverID"`
        Bookings []Booking `json:"bookings,omitempty" gorm:"foreignKey:VehicleID"`
}
