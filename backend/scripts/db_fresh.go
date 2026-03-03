package main

import (
	"fmt"
	"log"
	"voltlink-backend/config"
	"voltlink-backend/database"
	"voltlink-backend/seed"
)

func main() {
	fmt.Println("Starting database reset and fresh seeding...")

	cfg := config.Load()
	if cfg.DatabaseURL == "" {
		log.Fatal("DATABASE_URL environment variable is required")
	}

	database.Connect(cfg.DatabaseURL)

	fmt.Println("Cleaning all tables...")
	tables := []string{
		"users", "fleets", "vehicles", "bookings", "cpo_locations",
		"cpo_consumptions", "cpo_tariffs", "evses", "connectors",
		"energy_sources", "grid_locations", "grid_tariffs",
		"grid_pricing_change_logs", "ai_recommendations", "sessions",
		"energy_credit_accounts", "energy_credit_transactions",
		"driver_compliance_logs", "alerts", "cost_data_points",
		"usage_data_points", "discom_power_generations",
		"discom_demand_forecasts", "cpo_demand_forecasts",
		"family_members", "station_ratings", "station_issue_reports",
		"sustainability_scores",
	}

	for _, table := range tables {
		if err := database.DB.Exec(fmt.Sprintf("TRUNCATE TABLE %s RESTART IDENTITY CASCADE", table)).Error; err != nil {
			log.Printf("Warning: Failed to truncate %s (it might not exist yet): %v", table, err)
		}
	}

	fmt.Println("Running migrations...")
	database.Migrate()

	fmt.Println("Seeding fresh data...")
	seed.Run(database.DB)

	fmt.Println("Database reset and seeding completed successfully!")
}
