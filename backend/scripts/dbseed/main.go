package main

import (
	"fmt"
	"log"

	"voltlink-backend/config"
	"voltlink-backend/database"
	"voltlink-backend/seed"
)

func main() {
	fmt.Println("Starting database seeding...")

	cfg := config.Load()
	if cfg.DatabaseURL == "" {
		log.Fatal("DATABASE_URL environment variable is required")
	}

	database.Connect(cfg.DatabaseURL)

	fmt.Println("Running migrations (if needed)...")
	database.Migrate()

	fmt.Println("Seeding data...")
	seed.Run(database.DB)

	fmt.Println("Database seeding completed successfully!")
}

