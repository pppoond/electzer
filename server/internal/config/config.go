package config

import (
	"bufio"
	"errors"
	"os"
	"strconv"
	"strings"
	"time"
)

type Config struct {
	Port            string
	DatabaseURL     string
	DistDir         string
	CORSOrigin      string
	SessionDuration time.Duration
	RateLimitPerMin int
}

// Load reads environment variables (optionally hydrating from local .env during dev)
// and validates that required secrets/settings are present without hardcoded fallbacks.
func Load() (*Config, error) {
	loadDotEnv(".env", "../.env")

	dbURL := strings.TrimSpace(os.Getenv("DATABASE_URL"))
	if dbURL == "" {
		return nil, errors.New("DATABASE_URL environment variable is required")
	}

	port := strings.TrimSpace(os.Getenv("PORT"))
	if port == "" {
		port = "3001"
	}

	distDir := strings.TrimSpace(os.Getenv("DIST_DIR"))
	if distDir == "" {
		if _, err := os.Stat("dist"); err == nil {
			distDir = "dist"
		} else if _, err := os.Stat("../dist"); err == nil {
			distDir = "../dist"
		}
	}

	ttlHours := 24 * 30
	if raw := strings.TrimSpace(os.Getenv("SESSION_TTL_HOURS")); raw != "" {
		if parsed, err := strconv.Atoi(raw); err == nil && parsed > 0 {
			ttlHours = parsed
		}
	}

	rateLimit := 180
	if raw := strings.TrimSpace(os.Getenv("RATE_LIMIT_PER_MIN")); raw != "" {
		if parsed, err := strconv.Atoi(raw); err == nil && parsed > 0 {
			rateLimit = parsed
		}
	}

	return &Config{
		Port:            port,
		DatabaseURL:     dbURL,
		DistDir:         distDir,
		CORSOrigin:      strings.TrimSpace(os.Getenv("CORS_ORIGIN")),
		SessionDuration: time.Duration(ttlHours) * time.Hour,
		RateLimitPerMin: rateLimit,
	}, nil
}

func loadDotEnv(paths ...string) {
	for _, p := range paths {
		f, err := os.Open(p)
		if err != nil {
			continue
		}
		sc := bufio.NewScanner(f)
		for sc.Scan() {
			line := strings.TrimSpace(sc.Text())
			if line == "" || strings.HasPrefix(line, "#") {
				continue
			}
			k, v, ok := strings.Cut(line, "=")
			if !ok {
				continue
			}
			k = strings.TrimSpace(k)
			v = strings.Trim(strings.TrimSpace(v), `"'`)
			if k != "" && os.Getenv(k) == "" {
				_ = os.Setenv(k, v)
			}
		}
		_ = f.Close()
		return
	}
}
