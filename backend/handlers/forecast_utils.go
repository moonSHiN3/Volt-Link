package handlers

import (
	"time"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

// StationForecastPoint represents a single future forecast point for a charging station.
type StationForecastPoint struct {
	Date       time.Time
	ForecastKw float64
}

// computeStationForecast computes a simple, explainable forecast for a given charging station
// based on recent CPO consumption history.
//
// Strategy:
// - Look at the last 14 days of net_consumption for the station.
// - Build per-weekday averages and an overall average.
// - For each future day, use the weekday-specific average when available, otherwise fall back
//   to the overall average (and finally to a small constant if there is no history at all).
func computeStationForecast(cpoLocationID int64, horizonDays int) ([]StationForecastPoint, error) {
	if horizonDays <= 0 {
		return []StationForecastPoint{}, nil
	}

	now := time.Now()
	historyStart := now.AddDate(0, 0, -14)

	var history []models.CPOConsumption
	if err := database.DB.
		Where("cpo_location_id = ? AND date >= ?", cpoLocationID, historyStart).
		Find(&history).Error; err != nil {
		return nil, err
	}

	var (
		weekdaySums   [7]float64
		weekdayCounts [7]int
		total         float64
		count         int
	)

	for _, h := range history {
		wd := int(h.Date.Weekday())
		weekdaySums[wd] += h.NetConsumption
		weekdayCounts[wd]++
		total += h.NetConsumption
		count++
	}

	var overallAvg float64
	if count > 0 {
		overallAvg = total / float64(count)
	}

	// Ensure we always have a non-zero baseline to avoid flatlined charts with no data.
	const fallbackBaseline = 5000.0
	if overallAvg <= 0 {
		overallAvg = fallbackBaseline
	}

	points := make([]StationForecastPoint, 0, horizonDays)

	for i := 1; i <= horizonDays; i++ {
		day := now.AddDate(0, 0, i)
		wd := int(day.Weekday())

		base := overallAvg
		if weekdayCounts[wd] > 0 {
			base = weekdaySums[wd] / float64(weekdayCounts[wd])
		}
		if base <= 0 {
			base = overallAvg
		}

		// Apply a gentle upward trend across the horizon to reflect expected growth.
		trendFactor := 1.0 + (0.05 * float64(i) / float64(horizonDays))
		forecastKw := base * trendFactor

		points = append(points, StationForecastPoint{
			Date:       day,
			ForecastKw: forecastKw,
		})
	}

	return points, nil
}

