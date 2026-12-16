package usecase

import (
	"context"
	"errors"
	"strings"
	"time"

	"github.com/pppoond/electzer/server/internal/domain"
)

const defaultLessonID = "lesson-1-breadboard"

type ProgressUsecase struct {
	repo domain.ProgressRepository
	now  func() time.Time
}

var _ domain.ProgressUsecase = (*ProgressUsecase)(nil)

func NewProgressUsecase(repo domain.ProgressRepository) *ProgressUsecase {
	return &ProgressUsecase{
		repo: repo,
		now:  func() time.Time { return time.Now().UTC() },
	}
}

func (u *ProgressUsecase) Get(ctx context.Context, userID string) (*domain.UserProgress, error) {
	if strings.TrimSpace(userID) == "" {
		return nil, domain.ErrUnauthenticated
	}
	prog, err := u.repo.FindByUserID(ctx, userID)
	if errors.Is(err, domain.ErrNotFound) {
		return &domain.UserProgress{
			UserID:             userID,
			CompletedLessonIDs: []string{},
			CurrentLessonID:    defaultLessonID,
			UpdatedAt:          u.now(),
		}, nil
	}
	if err != nil {
		return nil, err
	}
	if prog.CompletedLessonIDs == nil {
		prog.CompletedLessonIDs = []string{}
	}
	return prog, nil
}

func (u *ProgressUsecase) Save(ctx context.Context, input domain.SaveProgressInput) error {
	if strings.TrimSpace(input.UserID) == "" {
		return domain.ErrUnauthenticated
	}
	completed := input.CompletedLessonIDs
	if completed == nil {
		completed = []string{}
	}
	current := strings.TrimSpace(input.CurrentLessonID)
	if current == "" {
		current = defaultLessonID
	}

	return u.repo.Upsert(ctx, &domain.UserProgress{
		UserID:             input.UserID,
		CompletedLessonIDs: completed,
		CurrentLessonID:    current,
		UpdatedAt:          u.now(),
	})
}
