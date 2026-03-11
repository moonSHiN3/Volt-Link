package models

import "time"

type User struct {
	ID         int64     `json:"id" gorm:"primaryKey;autoIncrement"`
	Name       string    `json:"name" binding:"required" gorm:"type:text;not null"`
	Email      string    `json:"email" binding:"required,email" gorm:"type:text;uniqueIndex;not null"`
	Phone      string    `json:"phone" gorm:"type:text"`
	Role       string    `json:"role" binding:"required" gorm:"type:text;not null"`
	V2GEnabled bool      `json:"v2g_enabled" gorm:"default:false"`
	IsActive   bool      `json:"is_active" gorm:"default:true"`
	CreatedAt  time.Time `json:"created_at" gorm:"autoCreateTime"`
	UpdatedAt  time.Time `json:"updated_at" gorm:"autoUpdateTime"`

	Fleets               []Fleet               `json:"fleets,omitempty" gorm:"foreignKey:FleetManagerID"`
	Bookings             []Booking             `json:"bookings,omitempty" gorm:"foreignKey:UserID"`
	AIRecommendations    []AIRecommendation    `json:"ai_recommendations,omitempty" gorm:"foreignKey:UserID"`
	CPOLocations         []CPOLocation         `json:"cpo_locations,omitempty" gorm:"foreignKey:CPOManagerUserID"`
	GridLocations        []GridLocation        `json:"grid_locations,omitempty" gorm:"foreignKey:DiscomManagerUserID"`
	DriverComplianceLogs []DriverComplianceLog `json:"driver_compliance_logs,omitempty" gorm:"foreignKey:UserID"`
	FamilyMembers        []FamilyMember        `json:"family_members,omitempty" gorm:"foreignKey:UserID"`
	StationRatings       []StationRating       `json:"station_ratings,omitempty" gorm:"foreignKey:UserID"`
	StationIssues        []StationIssueReport  `json:"station_issues,omitempty" gorm:"foreignKey:UserID"`
	SustainabilityScore   *SustainabilityScore   `json:"sustainability_score,omitempty" gorm:"foreignKey:UserID"`
	Vehicles              []Vehicle              `json:"vehicles,omitempty" gorm:"foreignKey:DriverID;references:ID"`
	EnergyCreditAccount   *EnergyCreditAccount   `json:"energy_credit_account,omitempty" gorm:"foreignKey:UserID"`
}
