package models

import "time"

type DiscomDemandForecast struct {
	ID             int64     `json:"id" gorm:"primaryKey;autoIncrement"`
	Date           time.Time `json:"date" gorm:"index:idx_discom_demand_date"`
	GridLocationID string    `json:"grid_location_id" gorm:"type:text;not null;index:idx_discom_demand_location"`
	ForecastKw     float64   `json:"forecast_kw" gorm:"type:numeric"`
	CreatedAt      time.Time `json:"created_at" gorm:"autoCreateTime"`

	GridLocation GridLocation `json:"grid_location,omitempty" gorm:"foreignKey:GridLocationID"`
}
