package models

import "time"

type AIRecommendation struct {
        ID                   string    `json:"id" gorm:"primaryKey;type:text"`
        UserID               int64     `json:"user_id" gorm:"not null"`
        VehicleID            *uint     `json:"vehicle_id,omitempty"`
        EVSEID               string    `json:"evse_id" gorm:"type:text"`
        ReasonSummary        string    `json:"reason_summary" gorm:"type:text"`
        CreatedAt            time.Time `json:"created_at" gorm:"autoCreateTime"`
        Type                 string    `json:"type" gorm:"type:text"`
        Status               string    `json:"status" gorm:"type:text;default:'WAITING'"`
        PredictedCost        float64   `json:"predicted_cost" gorm:"type:numeric"`
        PredictedKwh         float64   `json:"predicted_kwh" gorm:"type:numeric"`
        PredictedWaitTime    float64   `json:"predicted_wait_time" gorm:"type:numeric"`
        PredictedRevenueLoss float64   `json:"predicted_revenue_loss" gorm:"type:numeric"`

        User    User     `json:"user,omitempty" gorm:"foreignKey:UserID"`
        Vehicle *Vehicle `json:"vehicle,omitempty" gorm:"foreignKey:VehicleID"`
        EVSE    *EVSE    `json:"evse,omitempty" gorm:"foreignKey:EVSEID"`
}
