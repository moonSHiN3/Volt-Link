package handlers_test

import (
	"testing"

	"voltlink-backend/handlers"
)

func TestHaversineKm_DistanceOrdering(t *testing.T) {
	d0 := handlers.HaversineKm(12.97, 77.59, 12.97, 77.59)
	if d0 != 0 {
		t.Fatalf("expected 0 distance for identical points, got %f", d0)
	}

	d1 := handlers.HaversineKm(12.97, 77.59, 13.00, 77.60)
	if d1 <= 0 {
		t.Fatalf("expected positive distance for different points, got %f", d1)
	}
}

