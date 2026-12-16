package postgres

import (
	"context"
	"encoding/json"

	"github.com/pppoond/electzer/server/internal/domain"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type ProgressRepository struct {
	db *gorm.DB
}

var _ domain.ProgressRepository = (*ProgressRepository)(nil)

func NewProgressRepository(db *gorm.DB) *ProgressRepository {
	return &ProgressRepository{db: db}
}

func (r *ProgressRepository) FindByUserID(ctx context.Context, userID string) (*domain.UserProgress, error) {
	var model UserProgressModel
	if err := r.db.WithContext(ctx).Where("user_id = ?", userID).First(&model).Error; err != nil {
		return nil, mapError(err)
	}
	entity := model.toDomain()
	return &entity, nil
}

func (r *ProgressRepository) Upsert(ctx context.Context, progress *domain.UserProgress) error {
	completedBytes, err := json.Marshal(progress.CompletedLessonIDs)
	if err != nil {
		return err
	}
	model := UserProgressModel{
		UserID:               progress.UserID,
		CompletedLessonsJSON: completedBytes,
		CurrentLessonID:      progress.CurrentLessonID,
		UpdatedAt:            progress.UpdatedAt,
	}
	return mapError(r.db.WithContext(ctx).Clauses(clause.OnConflict{
		Columns:   []clause.Column{{Name: "user_id"}},
		DoUpdates: clause.AssignmentColumns([]string{"completed_lessons_json", "current_lesson_id", "updated_at"}),
	}).Create(&model).Error)
}
