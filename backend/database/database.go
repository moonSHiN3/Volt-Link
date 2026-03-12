package database

import (
	"fmt"
	"log"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"

	"voltlink-backend/models"
)

var DB *gorm.DB

// SetDB sets the global DB instance. Used only for testing (e.g. in-memory SQLite).
func SetDB(db *gorm.DB) {
	DB = db
}

func Connect(databaseURL string) {
	var err error
	DB, err = gorm.Open(postgres.Open(databaseURL), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Info),
	})
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}
	fmt.Println("Database connected successfully")
}

func Migrate() {
	err := DB.AutoMigrate(
		&models.User{},
		&models.Fleet{},
		&models.Vehicle{},
		&models.Booking{},
		&models.CPOLocation{},
		&models.CPOConsumption{},
		&models.CPOTariff{},
		&models.EVSE{},
		&models.Connector{},
		&models.EnergySource{},
		&models.GridLocation{},
		&models.GridTariff{},
		&models.GridPricingChangeLog{},
		&models.AIRecommendation{},
		&models.Session{},
		&models.DriverComplianceLog{},
		&models.Alert{},
		&models.CostDataPoint{},
		&models.UsageDataPoint{},
		&models.DiscomPowerGeneration{},
		&models.DiscomDemandForecast{},
		&models.CPODemandForecast{},
		&models.FamilyMember{},
		&models.StationRating{},
		&models.StationIssueReport{},
		&models.SustainabilityScore{},
		&models.EnergyCreditAccount{},
		&models.EnergyCreditLedgerEntry{},
		&models.EnergyCreditTransfer{},
	)
	if err != nil {
		log.Fatalf("Failed to migrate database: %v", err)
	}

	createCustomIndexes()

	fmt.Println("Database migration completed successfully")
}

func createCustomIndexes() {
	// Create partial unique index on driver_id to enforce 1-1 user-vehicle mapping.
	// This allows multiple vehicles with NULL driver_id (unassigned vehicles)
	// but only one vehicle per assigned driver.
	result := DB.Exec(`
		CREATE UNIQUE INDEX IF NOT EXISTS idx_vehicles_driver_id_unique
		ON vehicles (driver_id)
		WHERE driver_id IS NOT NULL
	`)
	if result.Error != nil {
		log.Printf("Warning: Failed to create driver_id unique index: %v", result.Error)
	}
}
