package models

type CostDataPoint struct {
	ID        uint    `json:"-" gorm:"primaryKey"`
	FleetID   string  `json:"fleet_id" gorm:"type:text"`
	Date      string  `json:"date" gorm:"type:text"`
	Actual    float64 `json:"actual" gorm:"type:numeric"`
	Predicted float64 `json:"predicted" gorm:"type:numeric"`
	Savings   float64 `json:"savings" gorm:"type:numeric"`

	Fleet *Fleet `json:"-" gorm:"foreignKey:FleetID"`
}

type UsageDataPoint struct {
	ID       uint    `json:"-" gorm:"primaryKey"`
	FleetID  string  `json:"fleet_id" gorm:"type:text"`
	Hour     string  `json:"hour" gorm:"type:text"`
	Kwh      float64 `json:"kwh" gorm:"type:numeric"`
	Vehicles int     `json:"vehicles" gorm:"type:integer"`

	Fleet *Fleet `json:"-" gorm:"foreignKey:FleetID"`
}
