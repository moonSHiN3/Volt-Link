package models

import "time"

type GridLocation struct {
	ID                   string    `json:"id" gorm:"primaryKey;type:text"`
	DiscomManagerUserID  int64     `json:"discom_manager_user_id" gorm:"not null"`
	OperatorID           string    `json:"operator_id" gorm:"type:text"`
	Name                 string    `json:"name" gorm:"type:text;not null"`
	City                 string    `json:"city" gorm:"type:text"`
	Country              string    `json:"country" gorm:"type:text"`
	Latitude             float64   `json:"latitude" gorm:"type:numeric"`
	Longitude            float64   `json:"longitude" gorm:"type:numeric"`
	CreatedAt            time.Time `json:"created_at" gorm:"autoCreateTime"`
	UpdatedAt            time.Time `json:"updated_at" gorm:"autoUpdateTime"`

	Manager      User           `json:"manager,omitempty" gorm:"foreignKey:DiscomManagerUserID"`
	GridTariffs  []GridTariff   `json:"grid_tariffs,omitempty" gorm:"foreignKey:LocationID"`
	CPOLocations []CPOLocation  `json:"cpo_locations,omitempty" gorm:"foreignKey:GridLocationID"`
}
