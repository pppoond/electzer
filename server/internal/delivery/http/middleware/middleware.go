package middleware

import (
	"context"
	"log"
	"net"
	"net/http"
	"sync"
	"time"

	"github.com/pppoond/electzer/server/internal/delivery/http/response"
	"github.com/pppoond/electzer/server/internal/domain"
)

const SessionCookieName = "electzer_session"

type contextKey string

const userContextKey contextKey = "electzer_user"

func UserFromContext(ctx context.Context) *domain.User {
	u, _ := ctx.Value(userContextKey).(*domain.User)
	return u
}

func Recover(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			if rec := recover(); rec != nil {
				log.Printf("[PANIC] %s %s: %v", r.Method, r.URL.Path, rec)
				response.FromError(w, domain.ErrInvalidState)
			}
		}()
		next.ServeHTTP(w, r)
	})
}

type statusRecorder struct {
	http.ResponseWriter
	status int
}

func (sr *statusRecorder) WriteHeader(code int) {
	sr.status = code
	sr.ResponseWriter.WriteHeader(code)
}

func Logger(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		rec := &statusRecorder{ResponseWriter: w, status: http.StatusOK}
		next.ServeHTTP(rec, r)
		log.Printf("[HTTP] %s %s -> %d (%s)", r.Method, r.URL.Path, rec.status, time.Since(start).Round(time.Millisecond))
	})
}

func CORS(allowedOrigin string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if allowedOrigin != "" {
				w.Header().Set("Access-Control-Allow-Origin", allowedOrigin)
				w.Header().Set("Access-Control-Allow-Credentials", "true")
				w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
				w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
				if r.Method == http.MethodOptions {
					w.WriteHeader(http.StatusNoContent)
					return
				}
			}
			next.ServeHTTP(w, r)
		})
	}
}

type ipWindow struct {
	count   int
	resetAt time.Time
}

// RateLimiter applies a lightweight per-IP fixed-window limit for API routes.
func RateLimiter(limitPerMin int) func(http.Handler) http.Handler {
	var mu sync.Mutex
	buckets := make(map[string]*ipWindow)

	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			ip := r.Header.Get("X-Forwarded-For")
			if ip == "" {
				host, _, err := net.SplitHostPort(r.RemoteAddr)
				if err == nil {
					ip = host
				} else {
					ip = r.RemoteAddr
				}
			}

			now := time.Now()
			mu.Lock()
			b, ok := buckets[ip]
			if !ok || now.After(b.resetAt) {
				b = &ipWindow{count: 0, resetAt: now.Add(time.Minute)}
				buckets[ip] = b
			}
			b.count++
			exceeded := b.count > limitPerMin
			mu.Unlock()

			if exceeded {
				response.JSON(w, http.StatusTooManyRequests, response.ErrorEnvelope{
					Error: response.ErrorBody{
						Code:    "RATE_LIMITED",
						Message: "ส่งคำขอถี่เกินไป กรุณารอสักครู่",
					},
				})
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}

// AttachUser resolves the session cookie if present and attaches *domain.User to request context.
func AttachUser(authUC domain.AuthUsecase) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if cookie, err := r.Cookie(SessionCookieName); err == nil && cookie.Value != "" {
				if user, err := authUC.Authenticate(r.Context(), cookie.Value); err == nil && user != nil {
					r = r.WithContext(context.WithValue(r.Context(), userContextKey, user))
				}
			}
			next.ServeHTTP(w, r)
		})
	}
}

func RequireAuth(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if UserFromContext(r.Context()) == nil {
			response.FromError(w, domain.ErrUnauthenticated)
			return
		}
		next(w, r)
	}
}
