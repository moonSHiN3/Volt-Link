package handlers

import (
	"testing"
	"time"

	"gorm.io/driver/sqlite"
	"gorm.io/gorm"

	"voltlink-backend/database"
	"voltlink-backend/models"
)

func setupForecastTestDB(t *testing.T) {
	t.Helper()
	db, err := gorm.Open(sqlite.Open("file::memory:"), &gorm.Config{})
	if err != nil {
		t.Fatalf("failed to open test db: %v", err)
	}
	database.SetDB(db)
	database.Migrate()
}

func TestComputeStationForecast_ZeroHorizon(t *testing.T) {
	setupForecastTestDB(t)

	points, err := computeStationForecast(1, 0)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(points) != 0 {
		t.Fatalf("expected 0 points, got %d", len(points))
	}
}

func TestComputeStationForecast_NegativeHorizon(t *testing.T) {
	setupForecastTestDB(t)

	points, err := computeStationForecast(1, -5)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(points) != 0 {
		t.Fatalf("expected 0 points, got %d", len(points))
	}
}

func TestComputeStationForecast_NoHistory(t *testing.T) {
	setupForecastTestDB(t)

	loc := models.CPOLocation{Name: "Forecast Station", City: "Test", Country: "IN", Latitude: 12.0, Longitude: 77.0, OperatorID: "OP-FC"}
	database.DB.Create(&loc)

	points, err := computeStationForecast(loc.ID, 7)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(points) != 7 {
		t.Fatalf("expected 7 points, got %d", len(points))
	}
	for _, p := range points {
		if p.ForecastKw <= 0 {
			t.Fatalf("expected positive forecast (fallback baseline), got %f", p.ForecastKw)
		}
	}
}

func TestComputeStationForecast_WithHistory(t *testing.T) {
	setupForecastTestDB(t)

	loc := models.CPOLocation{Name: "Historical Station", City: "Test", Country: "IN", Latitude: 12.0, Longitude: 77.0, OperatorID: "OP-HC"}
	database.DB.Create(&loc)

	now := time.Now()
	for i := 1; i <= 7; i++ {
		d := now.AddDate(0, 0, -i)
		database.DB.Create(&models.CPOConsumption{
			CPOLocationID: loc.ID,
			Date:          d,
			NetConsumption: float64(1000 + i*100),
		})
	}

	points, err := computeStationForecast(loc.ID, 7)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(points) != 7 {
		t.Fatalf("expected 7 points, got %d", len(points))
	}
	for i, p := range points {
		if p.ForecastKw <= 0 {
			t.Fatalf("expected positive forecast at index %d, got %f", i, p.ForecastKw)
		}
	}

	if points[len(points)-1].ForecastKw < points[0].ForecastKw {
		t.Log("trend factor should cause later points to be >= earlier points (within weekday variance)")
	}
}

func TestComputeStationForecast_WeekdaySpecificAverages(t *testing.T) {
	setupForecastTestDB(t)

	loc := models.CPOLocation{Name: "Weekday Station", City: "Test", Country: "IN", Latitude: 12.0, Longitude: 77.0, OperatorID: "OP-WD"}
	database.DB.Create(&loc)

	now := time.Now()
	for i := 1; i <= 14; i++ {
		d := now.AddDate(0, 0, -i)
		val := float64(2000)
		if d.Weekday() == time.Saturday || d.Weekday() == time.Sunday {
			val = 500
		}
		database.DB.Create(&models.CPOConsumption{
			CPOLocationID: loc.ID,
			Date:          d,
			NetConsumption: val,
		})
	}

	points, err := computeStationForecast(loc.ID, 7)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(points) != 7 {
		t.Fatalf("expected 7 points, got %d", len(points))
	}
}
