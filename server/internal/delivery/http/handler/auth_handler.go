package handler

import (
	"encoding/json"
	"net/http"
	"strings"
	"time"

	"github.com/pppoond/electzer/server/internal/delivery/http/middleware"
	"github.com/pppoond/electzer/server/internal/delivery/http/response"
	"github.com/pppoond/electzer/server/internal/domain"
)

const maxRequestBodyBytes = 2 << 20

type userDTO struct {
	ID          string `json:"id"`
	Email       string `json:"email"`
	DisplayName string `json:"displayName"`
}

func toUserDTO(u *domain.User) *userDTO {
	if u == nil {
		return nil
	}
	return &userDTO{
		ID:          u.ID,
		Email:       u.Email,
		DisplayName: u.DisplayName,
	}
}

type AuthHandler struct {
	authUC domain.AuthUsecase
}

func NewAuthHandler(authUC domain.AuthUsecase) *AuthHandler {
	return &AuthHandler{authUC: authUC}
}

func isHTTPS(r *http.Request) bool {
	return r.TLS != nil || strings.EqualFold(r.Header.Get("X-Forwarded-Proto"), "https")
}

func setSessionCookie(w http.ResponseWriter, r *http.Request, sess domain.Session) {
	maxAge := int(time.Until(sess.ExpiresAt).Seconds())
	if maxAge < 0 {
		maxAge = 0
	}
	http.SetCookie(w, &http.Cookie{
		Name:     middleware.SessionCookieName,
		Value:    sess.Token,
		Path:     "/",
		HttpOnly: true,
		Secure:   isHTTPS(r),
		SameSite: http.SameSiteLaxMode,
		MaxAge:   maxAge,
	})
}

func (h *AuthHandler) Me(w http.ResponseWriter, r *http.Request) {
	u := middleware.UserFromContext(r.Context())
	response.JSON(w, http.StatusOK, map[string]any{"user": toUserDTO(u)})
}

func (h *AuthHandler) Register(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Email       string `json:"email"`
		Password    string `json:"password"`
		DisplayName string `json:"displayName"`
	}
	r.Body = http.MaxBytesReader(w, r.Body, maxRequestBodyBytes)
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		response.FromError(w, domain.NewFieldError("รูปแบบ JSON ไม่ถูกต้อง"))
		return
	}

	res, err := h.authUC.Register(r.Context(), domain.RegisterInput{
		Email:       body.Email,
		Password:    body.Password,
		DisplayName: body.DisplayName,
	})
	if err != nil {
		response.FromError(w, err)
		return
	}

	setSessionCookie(w, r, res.Session)
	response.JSON(w, http.StatusCreated, map[string]any{"user": toUserDTO(&res.User)})
}

func (h *AuthHandler) Login(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	r.Body = http.MaxBytesReader(w, r.Body, maxRequestBodyBytes)
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		response.FromError(w, domain.NewFieldError("รูปแบบ JSON ไม่ถูกต้อง"))
		return
	}

	res, err := h.authUC.Login(r.Context(), domain.LoginInput{
		Email:    body.Email,
		Password: body.Password,
	})
	if err != nil {
		response.FromError(w, err)
		return
	}

	setSessionCookie(w, r, res.Session)
	response.JSON(w, http.StatusOK, map[string]any{"user": toUserDTO(&res.User)})
}

func (h *AuthHandler) Logout(w http.ResponseWriter, r *http.Request) {
	if cookie, err := r.Cookie(middleware.SessionCookieName); err == nil && cookie.Value != "" {
		_ = h.authUC.Logout(r.Context(), cookie.Value)
	}
	http.SetCookie(w, &http.Cookie{
		Name:     middleware.SessionCookieName,
		Value:    "",
		Path:     "/",
		HttpOnly: true,
		Secure:   isHTTPS(r),
		SameSite: http.SameSiteLaxMode,
		MaxAge:   -1,
	})
	response.JSON(w, http.StatusOK, map[string]bool{"ok": true})
}
