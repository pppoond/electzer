package handler

import (
	"encoding/json"
	"net/http"

	"github.com/pppoond/electzer/server/internal/delivery/http/middleware"
	"github.com/pppoond/electzer/server/internal/delivery/http/response"
	"github.com/pppoond/electzer/server/internal/domain"
)

type CircuitHandler struct {
	circuitUC domain.CircuitUsecase
}

func NewCircuitHandler(circuitUC domain.CircuitUsecase) *CircuitHandler {
	return &CircuitHandler{circuitUC: circuitUC}
}

func (h *CircuitHandler) List(w http.ResponseWriter, r *http.Request) {
	user := middleware.UserFromContext(r.Context())
	items, err := h.circuitUC.List(r.Context(), user.ID)
	if err != nil {
		response.FromError(w, err)
		return
	}
	payloads := make([]json.RawMessage, 0, len(items))
	for _, item := range items {
		payloads = append(payloads, item.Payload)
	}
	response.JSON(w, http.StatusOK, map[string]any{"circuits": payloads})
}

func (h *CircuitHandler) Save(w http.ResponseWriter, r *http.Request) {
	user := middleware.UserFromContext(r.Context())
	var rawDoc map[string]any
	r.Body = http.MaxBytesReader(w, r.Body, maxRequestBodyBytes)
	if err := json.NewDecoder(r.Body).Decode(&rawDoc); err != nil {
		response.FromError(w, domain.NewFieldError("รูปแบบ JSON ไม่ถูกต้อง"))
		return
	}

	id, _ := rawDoc["id"].(string)
	name, _ := rawDoc["name"].(string)
	desc, _ := rawDoc["description"].(string)

	saved, err := h.circuitUC.Save(r.Context(), domain.SaveCircuitInput{
		ID:          id,
		UserID:      user.ID,
		Name:        name,
		Description: desc,
		RawDocument: rawDoc,
	})
	if err != nil {
		response.FromError(w, err)
		return
	}
	response.JSON(w, http.StatusCreated, map[string]any{"circuit": saved.Payload})
}

func (h *CircuitHandler) Delete(w http.ResponseWriter, r *http.Request) {
	user := middleware.UserFromContext(r.Context())
	id := r.PathValue("id")
	if err := h.circuitUC.Delete(r.Context(), id, user.ID); err != nil {
		response.FromError(w, err)
		return
	}
	response.JSON(w, http.StatusOK, map[string]bool{"ok": true})
}
