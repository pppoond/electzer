package usecase

import (
	"context"
	"errors"
	"testing"

	"github.com/pppoond/electzer/server/internal/domain"
)

type fakeCircuitRepo struct {
	items map[string]*domain.Circuit
}

func newFakeCircuitRepo() *fakeCircuitRepo {
	return &fakeCircuitRepo{items: map[string]*domain.Circuit{}}
}

func (r *fakeCircuitRepo) ListByUserID(_ context.Context, userID string) ([]domain.Circuit, error) {
	out := make([]domain.Circuit, 0)
	for _, c := range r.items {
		if c.UserID == userID {
			out = append(out, *c)
		}
	}
	return out, nil
}

func (r *fakeCircuitRepo) FindByID(_ context.Context, id string) (*domain.Circuit, error) {
	c, ok := r.items[id]
	if !ok {
		return nil, domain.ErrNotFound
	}
	cp := *c
	return &cp, nil
}

func (r *fakeCircuitRepo) Upsert(_ context.Context, c *domain.Circuit) error {
	cp := *c
	r.items[c.ID] = &cp
	return nil
}

func (r *fakeCircuitRepo) DeleteByIDAndUserID(_ context.Context, id, userID string) error {
	if c, ok := r.items[id]; ok && c.UserID == userID {
		delete(r.items, id)
	}
	return nil
}

func TestCircuitUsecase_SaveValidationAndOwnership(t *testing.T) {
	ctx := context.Background()
	uc := NewCircuitUsecase(newFakeCircuitRepo())

	// Missing id & name -> FieldError
	_, err := uc.Save(ctx, domain.SaveCircuitInput{UserID: "usr_a"})
	var fieldErr *domain.FieldError
	if !errors.As(err, &fieldErr) || len(fieldErr.Fields) != 2 {
		t.Fatalf("expected FieldError with 2 fields, got %v", err)
	}

	// Owner saves circuit
	saved, err := uc.Save(ctx, domain.SaveCircuitInput{
		ID:          "proj_1",
		UserID:      "usr_a",
		Name:        "LED Blink",
		RawDocument: map[string]any{"components": []any{}, "wires": []any{}},
	})
	if err != nil || saved.ID != "proj_1" {
		t.Fatalf("unexpected save result: %+v err=%v", saved, err)
	}

	// Another user attempting to overwrite or delete gets ErrForbidden
	_, err = uc.Save(ctx, domain.SaveCircuitInput{
		ID:     "proj_1",
		UserID: "usr_b",
		Name:   "Hijack",
	})
	if !errors.Is(err, domain.ErrForbidden) {
		t.Fatalf("expected ErrForbidden on overwrite, got %v", err)
	}

	err = uc.Delete(ctx, "proj_1", "usr_b")
	if !errors.Is(err, domain.ErrForbidden) {
		t.Fatalf("expected ErrForbidden on delete, got %v", err)
	}

	// Owner can delete cleanly
	if err := uc.Delete(ctx, "proj_1", "usr_a"); err != nil {
		t.Fatalf("unexpected delete error: %v", err)
	}
}
