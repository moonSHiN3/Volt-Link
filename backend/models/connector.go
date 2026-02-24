package models

import "time"

type Connector struct {
	ID            string    `json:"id" gorm:"primaryKey;type:text"`
	EVSEID        string    `json:"evse_id" gorm:"type:text;not null"`
	ConnectorType string    `json:"connector_type" gorm:"type:text"`
	PowerKw       float64   `json:"power_kw" gorm:"type:numeric"`
	Status        string    `json:"status" gorm:"type:text;default:'available'"`
	TariffID      string    `json:"tariff_id" gorm:"type:text"`
	UpdatedAt     time.Time `json:"updated_at" gorm:"autoUpdateTime"`

	EVSE   EVSE       `json:"evse,omitempty" gorm:"foreignKey:EVSEID"`
	Tariff *CPOTariff `json:"tariff,omitempty" gorm:"foreignKey:TariffID"`
}
