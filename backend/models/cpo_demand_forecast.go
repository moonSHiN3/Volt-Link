package models

import "time"

// CPODemandForecast represents forecasted demand attributable to a specific CPO location.
type CPODemandForecast struct {
	ID            int64     `json:"id" gorm:"primaryKey;autoIncrement"`
	Date          time.Time `json:"date" gorm:"index:idx_cpo_demand_date"`
	CPOLocationID int64     `json:"cpo_location_id" gorm:"not null;index:idx_cpo_demand_station"`
	ForecastKw    float64   `json:"forecast_kw" gorm:"type:numeric"`
	CreatedAt     time.Time `json:"created_at" gorm:"autoCreateTime"`

	CPOLocation CPOLocation `json:"cpo_location,omitempty" gorm:"foreignKey:CPOLocationID"`
}

