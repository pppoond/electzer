package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/pppoond/electzer/server/internal/config"
	"github.com/pppoond/electzer/server/internal/delivery/http/handler"
	"github.com/pppoond/electzer/server/internal/delivery/http/router"
	"github.com/pppoond/electzer/server/internal/infrastructure/database"
	"github.com/pppoond/electzer/server/internal/infrastructure/security"
	"github.com/pppoond/electzer/server/internal/repository/postgres"
	"github.com/pppoond/electzer/server/internal/usecase"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("[Electzer] config error: %v", err)
	}

	ctx := context.Background()
	gdb, err := database.ConnectGORM(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("[Electzer] database connection failed: %v", err)
	}
	defer func() {
		if err := database.Close(gdb); err != nil {
			log.Printf("[Electzer] database close error: %v", err)
		}
	}()

	// Infrastructure
	hasher := security.NewScryptHasher()
	tokens := security.NewCryptoTokenGenerator()

	// Repositories
	userRepo := postgres.NewUserRepository(gdb)
	sessionRepo := postgres.NewSessionRepository(gdb)
	progressRepo := postgres.NewProgressRepository(gdb)
	circuitRepo := postgres.NewCircuitRepository(gdb)

	// Usecases
	authUC := usecase.NewAuthUsecase(userRepo, sessionRepo, progressRepo, hasher, tokens, cfg.SessionDuration)
	progressUC := usecase.NewProgressUsecase(progressRepo)
	circuitUC := usecase.NewCircuitUsecase(circuitRepo)

	// HTTP Delivery
	httpRouter := router.New(router.Dependencies{
		AuthUC:          authUC,
		HealthHandler:   handler.NewHealthHandler(func(ctx context.Context) error { return database.Ping(ctx, gdb) }),
		AuthHandler:     handler.NewAuthHandler(authUC),
		ProgressHandler: handler.NewProgressHandler(progressUC),
		CircuitHandler:  handler.NewCircuitHandler(circuitUC),
		CORSOrigin:      cfg.CORSOrigin,
		RateLimitPerMin: cfg.RateLimitPerMin,
		DistDir:         cfg.DistDir,
	})

	srv := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           httpRouter,
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       20 * time.Second,
		WriteTimeout:      20 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	go func() {
		log.Printf("[Electzer] Clean Architecture Go API listening on http://localhost:%s (Supabase PostgreSQL)", cfg.Port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("[Electzer] server error: %v", err)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		log.Printf("[Electzer] graceful shutdown error: %v", err)
	}
	log.Println("[Electzer] shutdown complete")
}
