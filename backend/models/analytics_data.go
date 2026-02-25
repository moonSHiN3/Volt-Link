package models

type CostDataPoint struct {
	ID        uint    `json:"-" gorm:"primaryKey"`
	Date      string  `json:"date" gorm:"type:text"`
	Actual    float64 `json:"actual" gorm:"type:numeric"`
	Predicted float64 `json:"predicted" gorm:"type:numeric"`
	Savings   float64 `json:"savings" gorm:"type:numeric"`
}

type UsageDataPoint struct {
	ID       uint    `json:"-" gorm:"primaryKey"`
	Hour     string  `json:"hour" gorm:"type:text"`
	Kwh      float64 `json:"kwh" gorm:"type:numeric"`
	Vehicles int     `json:"vehicles" gorm:"type:integer"`
}
