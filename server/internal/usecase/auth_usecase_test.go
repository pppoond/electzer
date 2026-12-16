package usecase

import (
	"context"
	"errors"
	"fmt"
	"testing"
	"time"

	"github.com/pppoond/electzer/server/internal/domain"
)

// --- In-memory fakes for zero-DB unit testing ---

type fakeUserRepo struct {
	byID    map[string]*domain.User
	byEmail map[string]*domain.User
}

func newFakeUserRepo() *fakeUserRepo {
	return &fakeUserRepo{byID: map[string]*domain.User{}, byEmail: map[string]*domain.User{}}
}

func (r *fakeUserRepo) Create(_ context.Context, u *domain.User) error {
	if _, exists := r.byEmail[u.Email]; exists {
		return domain.ErrConflict
	}
	cp := *u
	r.byID[u.ID] = &cp
	r.byEmail[u.Email] = &cp
	return nil
}

func (r *fakeUserRepo) FindByEmail(_ context.Context, email string) (*domain.User, error) {
	u, ok := r.byEmail[email]
	if !ok {
		return nil, domain.ErrNotFound
	}
	cp := *u
	return &cp, nil
}

func (r *fakeUserRepo) FindByID(_ context.Context, id string) (*domain.User, error) {
	u, ok := r.byID[id]
	if !ok {
		return nil, domain.ErrNotFound
	}
	cp := *u
	return &cp, nil
}

type fakeSessionRepo struct {
	byToken map[string]*domain.Session
}

func newFakeSessionRepo() *fakeSessionRepo {
	return &fakeSessionRepo{byToken: map[string]*domain.Session{}}
}

func (r *fakeSessionRepo) Create(_ context.Context, s *domain.Session) error {
	cp := *s
	r.byToken[s.Token] = &cp
	return nil
}

func (r *fakeSessionRepo) FindByToken(_ context.Context, token string) (*domain.Session, error) {
	s, ok := r.byToken[token]
	if !ok {
		return nil, domain.ErrNotFound
	}
	cp := *s
	return &cp, nil
}

func (r *fakeSessionRepo) DeleteByToken(_ context.Context, token string) error {
	delete(r.byToken, token)
	return nil
}

type fakeProgressRepo struct {
	byUser map[string]*domain.UserProgress
}

func newFakeProgressRepo() *fakeProgressRepo {
	return &fakeProgressRepo{byUser: map[string]*domain.UserProgress{}}
}

func (r *fakeProgressRepo) FindByUserID(_ context.Context, userID string) (*domain.UserProgress, error) {
	p, ok := r.byUser[userID]
	if !ok {
		return nil, domain.ErrNotFound
	}
	cp := *p
	return &cp, nil
}

func (r *fakeProgressRepo) Upsert(_ context.Context, p *domain.UserProgress) error {
	cp := *p
	r.byUser[p.UserID] = &cp
	return nil
}

type fakeHasher struct{}

func (fakeHasher) Hash(pw string) (string, error)    { return "hashed:" + pw, nil }
func (fakeHasher) Verify(pw, stored string) bool     { return stored == "hashed:"+pw }

type fakeTokens struct{ seq int }

func (t *fakeTokens) RandomHex(n int) (string, error) {
	t.seq++
	return fmt.Sprintf("tok_%d_%d", n, t.seq), nil
}

func TestAuthUsecase_RegisterLoginLogout(t *testing.T) {
	ctx := context.Background()
	uc := NewAuthUsecase(
		newFakeUserRepo(),
		newFakeSessionRepo(),
		newFakeProgressRepo(),
		fakeHasher{},
		&fakeTokens{},
		24*time.Hour,
	)

	// Validation error on bad email + short password
	_, err := uc.Register(ctx, domain.RegisterInput{Email: "invalid", Password: "123"})
	var fieldErr *domain.FieldError
	if !errors.As(err, &fieldErr) || len(fieldErr.Fields) != 2 {
		t.Fatalf("expected FieldError with 2 fields, got %v", err)
	}

	// Valid registration
	res, err := uc.Register(ctx, domain.RegisterInput{
		Email:       "Maker@Electzer.Dev",
		Password:    "secret123",
		DisplayName: "Maker",
	})
	if err != nil {
		t.Fatalf("unexpected register error: %v", err)
	}
	if res.User.Email != "maker@electzer.dev" || res.Session.Token == "" {
		t.Fatalf("unexpected register result: %+v", res)
	}

	// Duplicate email returns ErrConflict
	_, err = uc.Register(ctx, domain.RegisterInput{Email: "maker@electzer.dev", Password: "secret123"})
	if !errors.Is(err, domain.ErrConflict) {
		t.Fatalf("expected ErrConflict, got %v", err)
	}

	// Authenticate valid session
	authed, err := uc.Authenticate(ctx, res.Session.Token)
	if err != nil || authed.ID != res.User.ID {
		t.Fatalf("expected authenticated user, got user=%v err=%v", authed, err)
	}

	// Wrong password login returns ErrUnauthenticated
	_, err = uc.Login(ctx, domain.LoginInput{Email: "maker@electzer.dev", Password: "wrong"})
	if !errors.Is(err, domain.ErrUnauthenticated) {
		t.Fatalf("expected ErrUnauthenticated, got %v", err)
	}

	// Logout invalidates session
	if err := uc.Logout(ctx, res.Session.Token); err != nil {
		t.Fatalf("logout error: %v", err)
	}
	_, err = uc.Authenticate(ctx, res.Session.Token)
	if !errors.Is(err, domain.ErrUnauthenticated) {
		t.Fatalf("expected ErrUnauthenticated after logout, got %v", err)
	}
}
