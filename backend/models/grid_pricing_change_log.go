package models

import "time"

type GridPricingChangeLog struct {
	ID                int64     `json:"id" gorm:"primaryKey;autoIncrement"`
	TariffID          string    `json:"tariff_id" gorm:"type:text;not null"`
	ChangedByUserID   int64     `json:"changed_by_user_id" gorm:"not null"`
	ChangeType        string    `json:"change_type" gorm:"type:text"`
	OldPrice          float64   `json:"old_price" gorm:"type:numeric"`
	NewPrice          float64   `json:"new_price" gorm:"type:numeric"`
	OldEnergySourceID string    `json:"old_energy_source_id" gorm:"type:text"`
	NewEnergySourceID string    `json:"new_energy_source_id" gorm:"type:text"`
	OldTimeCategory   string    `json:"old_time_category" gorm:"type:text"`
	NewTimeCategory   string    `json:"new_time_category" gorm:"type:text"`
	Reason            string    `json:"reason" gorm:"type:text"`
	ChangedAt         time.Time `json:"changed_at" gorm:"autoCreateTime"`

	Tariff    GridTariff `json:"tariff,omitempty" gorm:"foreignKey:TariffID"`
	ChangedBy User       `json:"changed_by,omitempty" gorm:"foreignKey:ChangedByUserID"`
}
