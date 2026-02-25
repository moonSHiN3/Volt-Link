package models

import "time"

type DiscomHourlyLoad struct {
	ID             int64     `json:"id" gorm:"primaryKey;autoIncrement"`
	Date           time.Time `json:"date"`
	Hour           int       `json:"hour"` // 0-23
	GridLocationID string    `json:"grid_location_id" gorm:"type:text;not null"`
	TotalLoadKw    float64   `json:"total_load_kw" gorm:"type:numeric"`
	CreatedAt      time.Time `json:"created_at" gorm:"autoCreateTime"`

	GridLocation GridLocation `json:"grid_location,omitempty" gorm:"foreignKey:GridLocationID"`
}
