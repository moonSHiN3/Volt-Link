package models

import "time"

type FamilyMember struct {
	ID        int64     `json:"id" gorm:"primaryKey;autoIncrement"`
	UserID    int64     `json:"user_id" gorm:"not null;index"`
	Name      string    `json:"name" gorm:"type:text;not null"`
	Email     string    `json:"email" gorm:"type:text"`
	Phone     string    `json:"phone" gorm:"type:text"`
	Relation  string    `json:"relation" gorm:"type:text"` // spouse, child, parent, sibling
	CreatedAt time.Time `json:"created_at" gorm:"autoCreateTime"`

	User User `json:"user,omitempty" gorm:"foreignKey:UserID"`
}
