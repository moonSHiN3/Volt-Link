package main

import (
	"fmt"
	"log"

	"voltlink-backend/config"
	"voltlink-backend/database"
	"voltlink-backend/routes"
	"voltlink-backend/seed"
)

func main() {
	cfg := config.Load()

	if cfg.DatabaseURL == "" {
		log.Fatal("DATABASE_URL environment variable is required")
	}

	database.Connect(cfg.DatabaseURL)
	database.Migrate()
	seed.Run(database.DB)

	router := routes.SetupRouter()

	fmt.Printf("VoltLink API server starting on port %s\n", cfg.Port)
	if err := router.Run("0.0.0.0:" + cfg.Port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
