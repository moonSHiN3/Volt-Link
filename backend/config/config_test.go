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
