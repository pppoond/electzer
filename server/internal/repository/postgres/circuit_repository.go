package postgres

import (
	"context"

	"github.com/pppoond/electzer/server/internal/domain"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type CircuitRepository struct {
	db *gorm.DB
}

var _ domain.CircuitRepository = (*CircuitRepository)(nil)

func NewCircuitRepository(db *gorm.DB) *CircuitRepository {
	return &CircuitRepository{db: db}
}

func (r *CircuitRepository) ListByUserID(ctx context.Context, userID string) ([]domain.Circuit, error) {
	var models []SavedCircuitModel
	err := r.db.WithContext(ctx).
		Where("user_id = ?", userID).
		Order("updated_at DESC").
		Find(&models).Error
	if err != nil {
		return nil, mapError(err)
	}
	out := make([]domain.Circuit, 0, len(models))
	for _, m := range models {
		out = append(out, m.toDomain())
	}
	return out, nil
}

func (r *CircuitRepository) FindByID(ctx context.Context, id string) (*domain.Circuit, error) {
	var model SavedCircuitModel
	if err := r.db.WithContext(ctx).Where("id = ?", id).First(&model).Error; err != nil {
		return nil, mapError(err)
	}
	entity := model.toDomain()
	return &entity, nil
}

func (r *CircuitRepository) Upsert(ctx context.Context, circuit *domain.Circuit) error {
	var desc *string
	if circuit.Description != "" {
		d := circuit.Description
		desc = &d
	}
	model := SavedCircuitModel{
		ID:          circuit.ID,
		UserID:      circuit.UserID,
		Name:        circuit.Name,
		Description: desc,
		CircuitJSON: []byte(circuit.Payload),
		UpdatedAt:   circuit.UpdatedAt,
	}
	return mapError(r.db.WithContext(ctx).Clauses(clause.OnConflict{
		Columns:   []clause.Column{{Name: "id"}},
		DoUpdates: clause.AssignmentColumns([]string{"name", "description", "circuit_json", "updated_at"}),
	}).Create(&model).Error)
}

func (r *CircuitRepository) DeleteByIDAndUserID(ctx context.Context, id, userID string) error {
	return mapError(r.db.WithContext(ctx).
		Where("id = ? AND user_id = ?", id, userID).
		Delete(&SavedCircuitModel{}).Error)
}
