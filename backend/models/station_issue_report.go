package models

import "time"

type StationIssueReport struct {
	ID          int64     `json:"id" gorm:"primaryKey;autoIncrement"`
	UserID      int64     `json:"user_id" gorm:"not null;index"`
	StationID   int64     `json:"station_id" gorm:"not null;index"`
	IssueType   string    `json:"issue_type" gorm:"type:text;not null"` // not_working, safety_hazard, billing_issue, other
	Description string    `json:"description" gorm:"type:text"`
	Status      string    `json:"status" gorm:"type:text;default:'open'"` // open, acknowledged, resolved
	CreatedAt   time.Time `json:"created_at" gorm:"autoCreateTime"`
	UpdatedAt   time.Time `json:"updated_at" gorm:"autoUpdateTime"`

	User    User        `json:"user,omitempty" gorm:"foreignKey:UserID"`
	Station CPOLocation `json:"station,omitempty" gorm:"foreignKey:StationID"`
}
