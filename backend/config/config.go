package config

import "os"

type Config struct {
	DatabaseURL string
	Port        string
}

func Load() *Config {
	port := os.Getenv("GO_API_PORT")
	if port == "" {
		port = "3001"
	}

	return &Config{
		DatabaseURL: os.Getenv("DATABASE_URL"),
		Port:        port,
	}
}
