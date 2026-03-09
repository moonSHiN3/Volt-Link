package helpers

import (
	"testing"

	"gorm.io/driver/sqlite"
	"gorm.io/gorm"

	"voltlink-backend/database"
)

// SetupTestDB opens an in-memory SQLite DB, runs migrations, and sets database.DB.
// Call from tests that need a real DB. Returns the DB for optional cleanup.
func SetupTestDB(t *testing.T) *gorm.DB {
	t.Helper()
	// Use default in-memory (no cache=shared) so each test gets an isolated DB.
	db, err := gorm.Open(sqlite.Open("file::memory:"), &gorm.Config{})
	if err != nil {
		t.Fatalf("failed to open test db: %v", err)
	}
	database.SetDB(db)
	database.Migrate()
	return db
}
