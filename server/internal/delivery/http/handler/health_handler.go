package handler

import (
	"context"
	"net/http"
	"time"

	"github.com/pppoond/electzer/server/internal/delivery/http/response"
)

type DBPinger func(ctx context.Context) error

type HealthHandler struct {
	ping DBPinger
}

func NewHealthHandler(ping DBPinger) *HealthHandler {
	return &HealthHandler{ping: ping}
}

func (h *HealthHandler) Check(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 3*time.Second)
	defer cancel()
	if err := h.ping(ctx); err != nil {
		response.JSON(w, http.StatusServiceUnavailable, map[string]any{
			"ok":    false,
			"error": "database unavailable",
		})
		return
	}
	response.JSON(w, http.StatusOK, map[string]any{
		"ok": true,
		"db": "supabase-postgres",
	})
}
