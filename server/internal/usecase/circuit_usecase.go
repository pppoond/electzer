package usecase

import (
	"context"
	"encoding/json"
	"errors"
	"strings"
	"time"

	"github.com/pppoond/electzer/server/internal/domain"
)

type CircuitUsecase struct {
	repo domain.CircuitRepository
	now  func() time.Time
}

var _ domain.CircuitUsecase = (*CircuitUsecase)(nil)

func NewCircuitUsecase(repo domain.CircuitRepository) *CircuitUsecase {
	return &CircuitUsecase{
		repo: repo,
		now:  func() time.Time { return time.Now().UTC() },
	}
}

func (u *CircuitUsecase) List(ctx context.Context, userID string) ([]domain.Circuit, error) {
	if strings.TrimSpace(userID) == "" {
		return nil, domain.ErrUnauthenticated
	}
	items, err := u.repo.ListByUserID(ctx, userID)
	if err != nil {
		return nil, err
	}
	if items == nil {
		return []domain.Circuit{}, nil
	}
	return items, nil
}

func (u *CircuitUsecase) Save(ctx context.Context, input domain.SaveCircuitInput) (*domain.Circuit, error) {
	if strings.TrimSpace(input.UserID) == "" {
		return nil, domain.ErrUnauthenticated
	}

	id := strings.TrimSpace(input.ID)
	name := strings.TrimSpace(input.Name)

	var violations []domain.FieldViolation
	if id == "" {
		violations = append(violations, domain.FieldViolation{
			Field:   "id",
			Message: "ต้องระบุรหัสวงจร (id)",
		})
	}
	if name == "" {
		violations = append(violations, domain.FieldViolation{
			Field:   "name",
			Message: "ต้องระบุชื่อวงจร (name)",
		})
	}
	if len(violations) > 0 {
		return nil, domain.NewFieldError("ข้อมูลวงจรไม่ถูกต้อง", violations...)
	}

	// Enforce ownership: a user cannot overwrite a circuit ID owned by another user.
	existing, err := u.repo.FindByID(ctx, id)
	if err != nil && !errors.Is(err, domain.ErrNotFound) {
		return nil, err
	}
	if existing != nil && existing.UserID != input.UserID {
		return nil, domain.ErrForbidden
	}

	now := u.now()
	doc := make(map[string]any, len(input.RawDocument)+3)
	for k, v := range input.RawDocument {
		doc[k] = v
	}
	doc["id"] = id
	doc["name"] = name
	doc["updatedAt"] = now.Format(time.RFC3339)

	payload, err := json.Marshal(doc)
	if err != nil {
		return nil, domain.NewFieldError("ข้อมูลวงจรไม่สามารถแปลงเป็น JSON ได้")
	}

	circuit := &domain.Circuit{
		ID:          id,
		UserID:      input.UserID,
		Name:        name,
		Description: strings.TrimSpace(input.Description),
		Payload:     payload,
		UpdatedAt:   now,
	}
	if err := u.repo.Upsert(ctx, circuit); err != nil {
		return nil, err
	}
	return circuit, nil
}

func (u *CircuitUsecase) Delete(ctx context.Context, id, userID string) error {
	if strings.TrimSpace(userID) == "" {
		return domain.ErrUnauthenticated
	}
	id = strings.TrimSpace(id)
	if id == "" {
		return domain.NewFieldError("ไม่พบรหัสวงจร", domain.FieldViolation{
			Field:   "id",
			Message: "ต้องระบุรหัสวงจร",
		})
	}

	existing, err := u.repo.FindByID(ctx, id)
	if errors.Is(err, domain.ErrNotFound) {
		return nil
	}
	if err != nil {
		return err
	}
	if existing.UserID != userID {
		return domain.ErrForbidden
	}

	return u.repo.DeleteByIDAndUserID(ctx, id, userID)
}
