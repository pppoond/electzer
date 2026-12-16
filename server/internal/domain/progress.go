package domain

import (
	"context"
	"time"
)

type UserProgress struct {
	UserID             string
	CompletedLessonIDs []string
	CurrentLessonID    string
	UpdatedAt          time.Time
}

type SaveProgressInput struct {
	UserID             string
	CompletedLessonIDs []string
	CurrentLessonID    string
}

type ProgressRepository interface {
	FindByUserID(ctx context.Context, userID string) (*UserProgress, error)
	Upsert(ctx context.Context, progress *UserProgress) error
}

type ProgressUsecase interface {
	Get(ctx context.Context, userID string) (*UserProgress, error)
	Save(ctx context.Context, input SaveProgressInput) error
}
