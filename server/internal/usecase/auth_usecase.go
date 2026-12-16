package usecase

import (
	"context"
	"errors"
	"strings"
	"time"

	"github.com/pppoond/electzer/server/internal/domain"
)

type AuthUsecase struct {
	users      domain.UserRepository
	sessions   domain.SessionRepository
	progress   domain.ProgressRepository
	hasher     domain.PasswordHasher
	tokens     domain.TokenGenerator
	sessionTTL time.Duration
	now        func() time.Time
}

var _ domain.AuthUsecase = (*AuthUsecase)(nil)

func NewAuthUsecase(
	users domain.UserRepository,
	sessions domain.SessionRepository,
	progress domain.ProgressRepository,
	hasher domain.PasswordHasher,
	tokens domain.TokenGenerator,
	sessionTTL time.Duration,
) *AuthUsecase {
	return &AuthUsecase{
		users:      users,
		sessions:   sessions,
		progress:   progress,
		hasher:     hasher,
		tokens:     tokens,
		sessionTTL: sessionTTL,
		now:        func() time.Time { return time.Now().UTC() },
	}
}

func (u *AuthUsecase) Register(ctx context.Context, input domain.RegisterInput) (*domain.AuthResult, error) {
	email := strings.ToLower(strings.TrimSpace(input.Email))
	displayName := strings.TrimSpace(input.DisplayName)

	var violations []domain.FieldViolation
	if email == "" || !strings.Contains(email, "@") {
		violations = append(violations, domain.FieldViolation{
			Field:   "email",
			Message: "กรุณากรอกอีเมลให้ถูกต้อง",
		})
	}
	if len(input.Password) < 6 {
		violations = append(violations, domain.FieldViolation{
			Field:   "password",
			Message: "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร",
		})
	}
	if len(violations) > 0 {
		return nil, domain.NewFieldError(violations[0].Message, violations...)
	}

	if displayName == "" {
		displayName = strings.SplitN(email, "@", 2)[0]
	}

	hash, err := u.hasher.Hash(input.Password)
	if err != nil {
		return nil, err
	}
	uidRand, err := u.tokens.RandomHex(16)
	if err != nil {
		return nil, err
	}

	now := u.now()
	user := &domain.User{
		ID:           "usr_" + uidRand,
		Email:        email,
		DisplayName:  displayName,
		PasswordHash: hash,
		CreatedAt:    now,
	}
	if err := u.users.Create(ctx, user); err != nil {
		return nil, err
	}

	// Seed default lesson progress so initial GET /api/progress always has a consistent row.
	_ = u.progress.Upsert(ctx, &domain.UserProgress{
		UserID:             user.ID,
		CompletedLessonIDs: []string{},
		CurrentLessonID:    "lesson-1-breadboard",
		UpdatedAt:          now,
	})

	sess, err := u.issueSession(ctx, user.ID, now)
	if err != nil {
		return nil, err
	}

	return &domain.AuthResult{User: *user, Session: *sess}, nil
}

func (u *AuthUsecase) Login(ctx context.Context, input domain.LoginInput) (*domain.AuthResult, error) {
	email := strings.ToLower(strings.TrimSpace(input.Email))
	if email == "" || input.Password == "" {
		return nil, domain.ErrUnauthenticated
	}

	user, err := u.users.FindByEmail(ctx, email)
	if errors.Is(err, domain.ErrNotFound) {
		// Return identical error for unknown email and wrong password to avoid account enumeration.
		return nil, domain.ErrUnauthenticated
	}
	if err != nil {
		return nil, err
	}
	if !u.hasher.Verify(input.Password, user.PasswordHash) {
		return nil, domain.ErrUnauthenticated
	}

	sess, err := u.issueSession(ctx, user.ID, u.now())
	if err != nil {
		return nil, err
	}

	return &domain.AuthResult{User: *user, Session: *sess}, nil
}

func (u *AuthUsecase) Logout(ctx context.Context, token string) error {
	if strings.TrimSpace(token) == "" {
		return nil
	}
	return u.sessions.DeleteByToken(ctx, token)
}

func (u *AuthUsecase) Authenticate(ctx context.Context, token string) (*domain.User, error) {
	if strings.TrimSpace(token) == "" {
		return nil, domain.ErrUnauthenticated
	}
	sess, err := u.sessions.FindByToken(ctx, token)
	if errors.Is(err, domain.ErrNotFound) {
		return nil, domain.ErrUnauthenticated
	}
	if err != nil {
		return nil, err
	}
	if u.now().After(sess.ExpiresAt) {
		return nil, domain.ErrUnauthenticated
	}
	user, err := u.users.FindByID(ctx, sess.UserID)
	if errors.Is(err, domain.ErrNotFound) {
		return nil, domain.ErrUnauthenticated
	}
	if err != nil {
		return nil, err
	}
	return user, nil
}

func (u *AuthUsecase) issueSession(ctx context.Context, userID string, now time.Time) (*domain.Session, error) {
	token, err := u.tokens.RandomHex(32)
	if err != nil {
		return nil, err
	}
	sess := &domain.Session{
		Token:     token,
		UserID:    userID,
		ExpiresAt: now.Add(u.sessionTTL),
	}
	if err := u.sessions.Create(ctx, sess); err != nil {
		return nil, err
	}
	return sess, nil
}
