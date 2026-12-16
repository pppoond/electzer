package domain

import (
	"context"
	"encoding/json"
	"time"
)

type Circuit struct {
	ID          string
	UserID      string
	Name        string
	Description string
	Payload     json.RawMessage
	UpdatedAt   time.Time
}

type SaveCircuitInput struct {
	ID          string
	UserID      string
	Name        string
	Description string
	RawDocument map[string]any
}

type CircuitRepository interface {
	ListByUserID(ctx context.Context, userID string) ([]Circuit, error)
	FindByID(ctx context.Context, id string) (*Circuit, error)
	Upsert(ctx context.Context, circuit *Circuit) error
	DeleteByIDAndUserID(ctx context.Context, id, userID string) error
}

type CircuitUsecase interface {
	List(ctx context.Context, userID string) ([]Circuit, error)
	Save(ctx context.Context, input SaveCircuitInput) (*Circuit, error)
	Delete(ctx context.Context, id, userID string) error
}
