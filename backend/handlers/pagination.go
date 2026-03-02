package handlers

import (
	"math"
	"strconv"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// PaginationParams holds parsed page and page_size values.
type PaginationParams struct {
	Page     int `json:"page"`
	PageSize int `json:"page_size"`
}

// PaginationMeta contains pagination metadata returned in API responses.
type PaginationMeta struct {
	Page       int   `json:"page"`
	PageSize   int   `json:"page_size"`
	Total      int64 `json:"total"`
	TotalPages int   `json:"total_pages"`
}

// PaginatedResponse wraps list data with pagination metadata.
type PaginatedResponse struct {
	Data       interface{}    `json:"data"`
	Pagination PaginationMeta `json:"pagination"`
}

// ParsePagination extracts page and page_size from query params.
// Defaults: page=1, page_size=20. Max page_size=100.
func ParsePagination(c *gin.Context) PaginationParams {
	page := 1
	pageSize := 20

	if p := c.Query("page"); p != "" {
		if v, err := strconv.Atoi(p); err == nil && v > 0 {
			page = v
		}
	}

	if ps := c.Query("page_size"); ps != "" {
		if v, err := strconv.Atoi(ps); err == nil && v > 0 {
			pageSize = v
			if pageSize > 2000 {
				pageSize = 2000
			}
		}
	}

	return PaginationParams{Page: page, PageSize: pageSize}
}

// Paginate applies LIMIT/OFFSET to a GORM query, counts total rows, and returns a PaginatedResponse.
// The dest parameter should be a pointer to a slice (e.g., &[]models.User{}).
func Paginate(query *gorm.DB, params PaginationParams, dest interface{}) (PaginatedResponse, error) {
	var total int64

	// Count total matching rows (without limit/offset)
	if err := query.Count(&total).Error; err != nil {
		return PaginatedResponse{}, err
	}

	// Apply pagination
	offset := (params.Page - 1) * params.PageSize
	if err := query.Offset(offset).Limit(params.PageSize).Find(dest).Error; err != nil {
		return PaginatedResponse{}, err
	}

	totalPages := int(math.Ceil(float64(total) / float64(params.PageSize)))

	return PaginatedResponse{
		Data: dest,
		Pagination: PaginationMeta{
			Page:       params.Page,
			PageSize:   params.PageSize,
			Total:      total,
			TotalPages: totalPages,
		},
	}, nil
}
