package models

import "time"

type StationRating struct {
	ID        int64     `json:"id" gorm:"primaryKey;autoIncrement"`
	UserID    int64     `json:"user_id" gorm:"not null;index"`
	StationID int64     `json:"station_id" gorm:"not null;index"`
	SessionID string    `json:"session_id" gorm:"type:text"`
	Rating    int       `json:"rating" gorm:"type:integer;not null"` // 1-5
	Comment   string    `json:"comment" gorm:"type:text"`
	CreatedAt time.Time `json:"created_at" gorm:"autoCreateTime"`

	User    User        `json:"user,omitempty" gorm:"foreignKey:UserID"`
	Station CPOLocation `json:"station,omitempty" gorm:"foreignKey:StationID"`
}
