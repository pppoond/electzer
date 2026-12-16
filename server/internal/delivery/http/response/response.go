package response

import (
	"encoding/json"
	"errors"
	"net/http"

	"github.com/pppoond/electzer/server/internal/domain"
)

type ErrorBody struct {
	Code    string                  `json:"code"`
	Message string                  `json:"message"`
	Fields  []domain.FieldViolation `json:"fields,omitempty"`
}

type ErrorEnvelope struct {
	Error ErrorBody `json:"error"`
}

func JSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

// FromError maps any domain error to the uniform JSON error envelope across the entire API.
func FromError(w http.ResponseWriter, err error) {
	var fieldErr *domain.FieldError
	if errors.As(err, &fieldErr) {
		JSON(w, http.StatusBadRequest, ErrorEnvelope{
			Error: ErrorBody{
				Code:    "VALIDATION_ERROR",
				Message: fieldErr.Error(),
				Fields:  fieldErr.Fields,
			},
		})
		return
	}

	switch {
	case errors.Is(err, domain.ErrUnauthenticated):
		JSON(w, http.StatusUnauthorized, ErrorEnvelope{
			Error: ErrorBody{Code: "UNAUTHENTICATED", Message: "กรุณาเข้าสู่ระบบหรือตรวจสอบอีเมล/รหัสผ่าน"},
		})
	case errors.Is(err, domain.ErrForbidden):
		JSON(w, http.StatusForbidden, ErrorEnvelope{
			Error: ErrorBody{Code: "FORBIDDEN", Message: "คุณไม่มีสิทธิ์เข้าถึงหรือแก้ไขข้อมูลนี้"},
		})
	case errors.Is(err, domain.ErrNotFound):
		JSON(w, http.StatusNotFound, ErrorEnvelope{
			Error: ErrorBody{Code: "NOT_FOUND", Message: "ไม่พบข้อมูลที่ร้องขอ"},
		})
	case errors.Is(err, domain.ErrConflict):
		JSON(w, http.StatusConflict, ErrorEnvelope{
			Error: ErrorBody{Code: "CONFLICT", Message: "ข้อมูลนี้ถูกใช้งานแล้ว (เช่น อีเมลซ้ำ)"},
		})
	case errors.Is(err, domain.ErrInvalidState):
		JSON(w, http.StatusUnprocessableEntity, ErrorEnvelope{
			Error: ErrorBody{Code: "INVALID_STATE", Message: "สถานะข้อมูลไม่ถูกต้องตามเงื่อนไขระบบ"},
		})
	default:
		JSON(w, http.StatusInternalServerError, ErrorEnvelope{
			Error: ErrorBody{Code: "INTERNAL_ERROR", Message: "เกิดข้อผิดพลาดภายในระบบ กรุณาลองใหม่อีกครั้ง"},
		})
	}
}
