package models

import "time"

type CPOLocation struct {
	ID               int64     `json:"id" gorm:"primaryKey;autoIncrement"`
	CPOManagerUserID int64     `json:"cpo_manager_user_id" gorm:"not null"`
	GridLocationID   string    `json:"grid_location_id" gorm:"type:text"`
	OperatorID       string    `json:"operator_id" gorm:"type:text"`
	Name             string    `json:"name" gorm:"type:text;not null"`
	City             string    `json:"city" gorm:"type:text"`
	Country          string    `json:"country" gorm:"type:text"`
	Latitude         float64   `json:"latitude" gorm:"type:numeric"`
	Longitude        float64   `json:"longitude" gorm:"type:numeric"`
	CreatedAt        time.Time `json:"created_at" gorm:"autoCreateTime"`
	UpdatedAt        time.Time `json:"updated_at" gorm:"autoUpdateTime"`

	Manager        User             `json:"manager,omitempty" gorm:"foreignKey:CPOManagerUserID"`
	GridLocation   *GridLocation    `json:"grid_location,omitempty" gorm:"foreignKey:GridLocationID"`
	EVSEs          []EVSE           `json:"evses,omitempty" gorm:"foreignKey:LocationID"`
	CPOTariffs     []CPOTariff      `json:"cpo_tariffs,omitempty" gorm:"foreignKey:LocationID"`
	CPOConsumption []CPOConsumption `json:"cpo_consumption,omitempty" gorm:"foreignKey:CPOLocationID"`
}
