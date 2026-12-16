package usecase

import (
	"context"
	"testing"

	"github.com/pppoond/electzer/server/internal/domain"
)

func TestProgressUsecase_DefaultAndSave(t *testing.T) {
	ctx := context.Background()
	uc := NewProgressUsecase(newFakeProgressRepo())

	// Missing row falls back to default lesson
	p, err := uc.Get(ctx, "usr_1")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if p.CurrentLessonID != "lesson-1-breadboard" || len(p.CompletedLessonIDs) != 0 {
		t.Fatalf("unexpected default progress: %+v", p)
	}

	// Save progress and retrieve
	err = uc.Save(ctx, domain.SaveProgressInput{
		UserID:             "usr_1",
		CompletedLessonIDs: []string{"lesson-1-breadboard"},
		CurrentLessonID:    "lesson-2-ohms-law",
	})
	if err != nil {
		t.Fatalf("save error: %v", err)
	}

	got, err := uc.Get(ctx, "usr_1")
	if err != nil || got.CurrentLessonID != "lesson-2-ohms-law" || len(got.CompletedLessonIDs) != 1 {
		t.Fatalf("unexpected saved progress: %+v err=%v", got, err)
	}
}
