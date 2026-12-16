package router

import (
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/pppoond/electzer/server/internal/delivery/http/handler"
	"github.com/pppoond/electzer/server/internal/delivery/http/middleware"
	"github.com/pppoond/electzer/server/internal/domain"
)

type Dependencies struct {
	AuthUC          domain.AuthUsecase
	HealthHandler   *handler.HealthHandler
	AuthHandler     *handler.AuthHandler
	ProgressHandler *handler.ProgressHandler
	CircuitHandler  *handler.CircuitHandler
	CORSOrigin      string
	RateLimitPerMin int
	DistDir         string
}

func New(deps Dependencies) http.Handler {
	apiMux := http.NewServeMux()
	apiMux.HandleFunc("GET /api/health", deps.HealthHandler.Check)
	apiMux.HandleFunc("GET /api/auth/me", deps.AuthHandler.Me)
	apiMux.HandleFunc("POST /api/auth/register", deps.AuthHandler.Register)
	apiMux.HandleFunc("POST /api/auth/login", deps.AuthHandler.Login)
	apiMux.HandleFunc("POST /api/auth/logout", deps.AuthHandler.Logout)

	apiMux.HandleFunc("GET /api/progress", middleware.RequireAuth(deps.ProgressHandler.Get))
	apiMux.HandleFunc("PUT /api/progress", middleware.RequireAuth(deps.ProgressHandler.Save))
	apiMux.HandleFunc("GET /api/circuits", middleware.RequireAuth(deps.CircuitHandler.List))
	apiMux.HandleFunc("POST /api/circuits", middleware.RequireAuth(deps.CircuitHandler.Save))
	apiMux.HandleFunc("DELETE /api/circuits/{id}", middleware.RequireAuth(deps.CircuitHandler.Delete))

	// Apply rate limiter and session resolution only on /api/* endpoints.
	apiHandler := middleware.RateLimiter(deps.RateLimitPerMin)(
		middleware.AttachUser(deps.AuthUC)(apiMux),
	)

	rootMux := http.NewServeMux()
	rootMux.Handle("/api/", apiHandler)

	if deps.DistDir != "" {
		if info, err := os.Stat(deps.DistDir); err == nil && info.IsDir() {
			rootMux.Handle("/", spaHandler(deps.DistDir))
		}
	}

	return middleware.Recover(
		middleware.Logger(
			middleware.CORS(deps.CORSOrigin)(rootMux),
		),
	)
}

func spaHandler(distDir string) http.Handler {
	fs := http.FileServer(http.Dir(distDir))
	indexPath := filepath.Join(distDir, "index.html")
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		urlPath := r.URL.Path
		clean := filepath.Clean(strings.TrimPrefix(urlPath, "/"))
		candidate := filepath.Join(distDir, clean)
		if info, err := os.Stat(candidate); err == nil && !info.IsDir() {
			switch {
			case strings.HasPrefix(urlPath, "/assets/"):
				w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
			case urlPath == "/sw.js" || urlPath == "/registerSW.js" || strings.HasSuffix(urlPath, ".webmanifest"):
				w.Header().Set("Cache-Control", "no-cache")
				if strings.HasSuffix(urlPath, ".webmanifest") {
					w.Header().Set("Content-Type", "application/manifest+json; charset=utf-8")
				}
			case urlPath == "/index.html":
				w.Header().Set("Cache-Control", "no-cache")
			}
			fs.ServeHTTP(w, r)
			return
		}
		w.Header().Set("Cache-Control", "no-cache")
		http.ServeFile(w, r, indexPath)
	})
}
