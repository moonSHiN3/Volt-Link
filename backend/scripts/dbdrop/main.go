package main

import (
	"fmt"
	"log"

	"voltlink-backend/config"
	"voltlink-backend/database"
)

func main() {
	fmt.Println("Dropping all configured database tables (no migrations, no seed)...")

	cfg := config.Load()
	if cfg.DatabaseURL == "" {
		log.Fatal("DATABASE_URL environment variable is required")
	}

	database.Connect(cfg.DatabaseURL)

	tables := []string{
		"users", "fleets", "vehicles", "bookings", "cpo_locations",
		"cpo_consumptions", "cpo_tariffs", "evses", "connectors",
		"energy_sources", "grid_locations", "grid_tariffs",
		"grid_pricing_change_logs", "ai_recommendations", "sessions",
		"energy_credit_accounts", "energy_credit_ledger_entries",
		"energy_credit_transfers", "energy_credit_transactions",
		"fleet_credit_accounts", "fleet_credit_ledger_entries",
		"fleet_credit_transfers", "fleet_credit_applications",
		"driver_compliance_logs", "alerts", "cost_data_points",
		"usage_data_points", "discom_power_generations",
		"discom_demand_forecasts", "cpo_demand_forecasts",
		"family_members", "station_ratings", "station_issue_reports",
		"sustainability_scores",
	}

	for _, table := range tables {
		if err := database.DB.Exec(fmt.Sprintf("DROP TABLE IF EXISTS %s CASCADE", table)).Error; err != nil {
			log.Printf("Warning: Failed to drop %s: %v", table, err)
		}
	}

	fmt.Println("Finished dropping tables. Database is now without these tables.")
}

