package seed_test

import (
	"testing"

	"voltlink-backend/seed"
	"voltlink-backend/tests/helpers"
)

// TestSeedRun_Success runs the full seed pipeline against the test DB.
// It exercises seed.Run and all seeded domains (core, charging infra, operational data, etc.).
func TestSeedRun_Success(t *testing.T) {
	db := helpers.SetupTestDB(t)
	seed.Run(db)
	// No error and DB is populated; further assertions could check row counts per table.
}
