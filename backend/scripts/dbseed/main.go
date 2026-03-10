package main

import (
	"log"

	"voltlink-backend/config"
	"voltlink-backend/database"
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
}

