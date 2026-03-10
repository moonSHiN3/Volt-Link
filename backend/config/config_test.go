package config

import (
	"os"
	"testing"
)

func TestLoad_DefaultPort(t *testing.T) {
	os.Unsetenv("GO_API_PORT")
	os.Unsetenv("DATABASE_URL")
	cfg := Load()
	if cfg == nil {
		t.Fatal("Load() returned nil")
	}
	if cfg.Port != "3001" {
		t.Errorf("expected default port 3001, got %s", cfg.Port)
	}
}

func TestLoad_EnvPort(t *testing.T) {
	os.Setenv("GO_API_PORT", "9999")
	t.Cleanup(func() { os.Unsetenv("GO_API_PORT") })
	cfg := Load()
	if cfg.Port != "9999" {
		t.Errorf("expected port 9999, got %s", cfg.Port)
	}
}

func TestLoad_DatabaseURLFromEnv(t *testing.T) {
	const dbEnvKey = "DATABASE_URL"

	origDB := os.Getenv(dbEnvKey)
	t.Cleanup(func() {
		if origDB == "" {
			os.Unsetenv(dbEnvKey)
		} else {
			_ = os.Setenv(dbEnvKey, origDB)
		}
	})

	if err := os.Setenv(dbEnvKey, "postgres://user:pass@localhost:5432/dbname"); err != nil {
		t.Fatalf("failed to set %s: %v", dbEnvKey, err)
	}

	cfg := Load()
	if cfg == nil {
		t.Fatal("Load() returned nil")
	}
	if cfg.DatabaseURL != "postgres://user:pass@localhost:5432/dbname" {
		t.Fatalf("expected DatabaseURL from env, got %q", cfg.DatabaseURL)
	}
}
