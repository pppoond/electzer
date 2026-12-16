package handler

import (
	"encoding/json"
	"net/http"

	"github.com/pppoond/electzer/server/internal/delivery/http/middleware"
	"github.com/pppoond/electzer/server/internal/delivery/http/response"
	"github.com/pppoond/electzer/server/internal/domain"
)

type ProgressHandler struct {
	progressUC domain.ProgressUsecase
}

func NewProgressHandler(progressUC domain.ProgressUsecase) *ProgressHandler {
	return &ProgressHandler{progressUC: progressUC}
}

func (h *ProgressHandler) Get(w http.ResponseWriter, r *http.Request) {
	user := middleware.UserFromContext(r.Context())
	prog, err := h.progressUC.Get(r.Context(), user.ID)
	if err != nil {
		response.FromError(w, err)
		return
	}
	response.JSON(w, http.StatusOK, map[string]any{
		"completedLessonIds": prog.CompletedLessonIDs,
		"currentLessonId":    prog.CurrentLessonID,
	})
}

func (h *ProgressHandler) Save(w http.ResponseWriter, r *http.Request) {
	user := middleware.UserFromContext(r.Context())
	var body struct {
		CompletedLessonIDs []string `json:"completedLessonIds"`
		CurrentLessonID    string   `json:"currentLessonId"`
	}
	r.Body = http.MaxBytesReader(w, r.Body, maxRequestBodyBytes)
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		response.FromError(w, domain.NewFieldError("รูปแบบ JSON ไม่ถูกต้อง"))
		return
	}

	err := h.progressUC.Save(r.Context(), domain.SaveProgressInput{
		UserID:             user.ID,
		CompletedLessonIDs: body.CompletedLessonIDs,
		CurrentLessonID:    body.CurrentLessonID,
	})
	if err != nil {
		response.FromError(w, err)
		return
	}
	response.JSON(w, http.StatusOK, map[string]bool{"ok": true})
}
