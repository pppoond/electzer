package postgres

import (
	"context"

	"github.com/pppoond/electzer/server/internal/domain"
	"gorm.io/gorm"
)

type SessionRepository struct {
	db *gorm.DB
}

var _ domain.SessionRepository = (*SessionRepository)(nil)

func NewSessionRepository(db *gorm.DB) *SessionRepository {
	return &SessionRepository{db: db}
}

func (r *SessionRepository) Create(ctx context.Context, session *domain.Session) error {
	model := SessionModel{
		Token:     session.Token,
		UserID:    session.UserID,
		ExpiresAt: session.ExpiresAt,
	}
	return mapError(r.db.WithContext(ctx).Create(&model).Error)
}

func (r *SessionRepository) FindByToken(ctx context.Context, token string) (*domain.Session, error) {
	var model SessionModel
	if err := r.db.WithContext(ctx).Where("token = ?", token).First(&model).Error; err != nil {
		return nil, mapError(err)
	}
	entity := model.toDomain()
	return &entity, nil
}

func (r *SessionRepository) DeleteByToken(ctx context.Context, token string) error {
	return mapError(r.db.WithContext(ctx).Where("token = ?", token).Delete(&SessionModel{}).Error)
}
