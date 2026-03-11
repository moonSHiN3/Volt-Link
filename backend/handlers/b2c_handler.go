package handlers

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

// GetFamilyMembers godoc
// @Summary List family members
// @Description Get all family members for a user
// @Tags users
// @Accept json
// @Produce json
// @Param id path int true "User ID"
// @Success 200 {array} models.FamilyMember
// @Failure 400 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /users/{id}/family [get]
func GetFamilyMembers(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
		return
	}

	var members []models.FamilyMember
	if err := database.DB.Where("user_id = ?", id).Find(&members).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, members)
}

// AddFamilyMember godoc
// @Summary Add a family member
// @Description Add a new family member to a user account
// @Tags users
// @Accept json
// @Produce json
// @Param id path int true "User ID"
// @Param member body models.FamilyMember true "Family member object"
// @Success 201 {object} models.FamilyMember
// @Failure 400 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /users/{id}/family [post]
func AddFamilyMember(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
		return
	}

	var member models.FamilyMember
	if err := c.ShouldBindJSON(&member); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	member.ID = 0
	member.UserID = id
	if err := database.DB.Create(&member).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, member)
}

// DeleteFamilyMember godoc
// @Summary Remove a family member
// @Description Remove a family member from a user account
// @Tags users
// @Accept json
// @Produce json
// @Param id path int true "User ID"
// @Param fid path int true "Family Member ID"
// @Success 200 {object} map[string]string
// @Failure 400 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /users/{id}/family/{fid} [delete]
func DeleteFamilyMember(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
		return
	}

	fid, err := strconv.ParseInt(c.Param("fid"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid family member ID"})
		return
	}

	if err := database.DB.Where("id = ? AND user_id = ?", fid, id).Delete(&models.FamilyMember{}).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Family member removed"})
}

// GetSustainabilityScore godoc
// @Summary Get sustainability score
// @Description Get the sustainability score and carbon ranking for a user
// @Tags users
// @Accept json
// @Produce json
// @Param id path int true "User ID"
// @Success 200 {object} models.SustainabilityScore
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /users/{id}/sustainability [get]
func GetSustainabilityScore(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
		return
	}

	var score models.SustainabilityScore
	if err := database.DB.Preload("User").Where("user_id = ?", id).First(&score).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Sustainability score not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, score)
}

// InitializeSustainabilityScore godoc
// @Summary Initialize sustainability score
// @Description Initialize or get existing sustainability score for a user
// @Tags users
// @Accept json
// @Produce json
// @Param id path int true "User ID"
// @Success 200 {object} models.SustainabilityScore
// @Success 201 {object} models.SustainabilityScore
// @Failure 400 {object} map[string]string
// @Failure 404 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /users/{id}/sustainability [post]
func InitializeSustainabilityScore(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
		return
	}

	var user models.User
	if err := database.DB.First(&user, id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	var score models.SustainabilityScore
	err = database.DB.Where("user_id = ?", id).First(&score).Error
	if err == nil {
		c.JSON(http.StatusOK, score)
		return
	}
	if err != gorm.ErrRecordNotFound {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	score = models.SustainabilityScore{
		UserID:            id,
		GreenScore:        0,
		CarbonSavedKg:     0,
		RenewablePercent:  0,
		TotalSessionCount: 0,
		CarbonRank:        0,
	}
	if err := database.DB.Create(&score).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, score)
}

// SustainabilityLeaderboardEntry represents a user's position in the sustainability leaderboard
type SustainabilityLeaderboardEntry struct {
	Rank              int     `json:"rank"`
	UserID            int64   `json:"user_id"`
	UserName          string  `json:"user_name"`
	GreenScore        float64 `json:"green_score"`
	CarbonSavedKg     float64 `json:"carbon_saved_kg"`
	RenewablePercent  float64 `json:"renewable_percent"`
	TotalSessionCount int     `json:"total_session_count"`
}

// GetSustainabilityLeaderboard godoc
// @Summary Get sustainability leaderboard
// @Description Get the top users ranked by green score
// @Tags users
// @Accept json
// @Produce json
// @Param limit query int false "Number of entries to return (default 10, max 100)"
// @Success 200 {array} SustainabilityLeaderboardEntry
// @Failure 500 {object} map[string]string
// @Router /users/sustainability/leaderboard [get]
func GetSustainabilityLeaderboard(c *gin.Context) {
	limit := 10
	if l := c.Query("limit"); l != "" {
		if parsed, err := strconv.Atoi(l); err == nil && parsed > 0 {
			limit = parsed
			if limit > 100 {
				limit = 100
			}
		}
	}

	var scores []models.SustainabilityScore
	if err := database.DB.Preload("User").Order("green_score DESC").Limit(limit).Find(&scores).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	leaderboard := make([]SustainabilityLeaderboardEntry, len(scores))
	for i, score := range scores {
		userName := ""
		if score.User.Name != "" {
			userName = score.User.Name
		}
		leaderboard[i] = SustainabilityLeaderboardEntry{
			Rank:              i + 1,
			UserID:            score.UserID,
			UserName:          userName,
			GreenScore:        score.GreenScore,
			CarbonSavedKg:     score.CarbonSavedKg,
			RenewablePercent:  score.RenewablePercent,
			TotalSessionCount: score.TotalSessionCount,
		}
	}

	c.JSON(http.StatusOK, leaderboard)
}

// GetAllUserSessions godoc
// @Summary Get all user charging sessions
// @Description Get all charging sessions for a user with optional status filtering. Returns a slim session payload (charging stats and status only).
// @Tags users
// @Accept json
// @Produce json
// @Param id path int true "User ID"
// @Param status query string false "Filter by status (e.g., active, completed)"
// @Success 200 {array} handlers.SessionDetailResponse
// @Failure 400 {object} map[string]string
// @Failure 500 {object} map[string]string
// @Router /users/{id}/sessions [get]
func GetAllUserSessions(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
		return
	}

	var sessions []models.Session
	query := database.DB.Model(&models.Session{}).Where("user_id = ?", id)

	if status := c.Query("status"); status != "" {
		query = query.Where("status = ?", status)
	}

	if err := query.Order("start_time DESC").Find(&sessions).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	out := make([]SessionDetailResponse, 0, len(sessions))
	for i := range sessions {
		out = append(out, ToSessionDetailResponse(&sessions[i]))
	}

	c.JSON(http.StatusOK, out)
}
