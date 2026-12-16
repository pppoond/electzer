package postgres

import (
	"encoding/json"
	"time"

	"github.com/pppoond/electzer/server/internal/domain"
)

type UserModel struct {
	ID           string    `gorm:"column:id;primaryKey"`
	Email        string    `gorm:"column:email;uniqueIndex;not null"`
	DisplayName  string    `gorm:"column:display_name;not null"`
	PasswordHash string    `gorm:"column:password_hash;not null"`
	CreatedAt    time.Time `gorm:"column:created_at;not null"`
}

func (UserModel) TableName() string { return "users" }

func (m UserModel) toDomain() domain.User {
	return domain.User{
		ID:           m.ID,
		Email:        m.Email,
		DisplayName:  m.DisplayName,
		PasswordHash: m.PasswordHash,
		CreatedAt:    m.CreatedAt,
	}
}

type SessionModel struct {
	Token     string    `gorm:"column:token;primaryKey"`
	UserID    string    `gorm:"column:user_id;not null"`
	ExpiresAt time.Time `gorm:"column:expires_at;not null"`
}

func (SessionModel) TableName() string { return "sessions" }

func (m SessionModel) toDomain() domain.Session {
	return domain.Session{
		Token:     m.Token,
		UserID:    m.UserID,
		ExpiresAt: m.ExpiresAt,
	}
}

type UserProgressModel struct {
	UserID               string    `gorm:"column:user_id;primaryKey"`
	CompletedLessonsJSON []byte    `gorm:"column:completed_lessons_json;type:jsonb;not null"`
	CurrentLessonID      string    `gorm:"column:current_lesson_id;not null"`
	UpdatedAt            time.Time `gorm:"column:updated_at;not null"`
}

func (UserProgressModel) TableName() string { return "user_progress" }

func (m UserProgressModel) toDomain() domain.UserProgress {
	var completed []string
	if err := json.Unmarshal(m.CompletedLessonsJSON, &completed); err != nil || completed == nil {
		completed = []string{}
	}
	return domain.UserProgress{
		UserID:             m.UserID,
		CompletedLessonIDs: completed,
		CurrentLessonID:    m.CurrentLessonID,
		UpdatedAt:          m.UpdatedAt,
	}
}

type SavedCircuitModel struct {
	ID          string    `gorm:"column:id;primaryKey"`
	UserID      string    `gorm:"column:user_id;not null"`
	Name        string    `gorm:"column:name;not null"`
	Description *string   `gorm:"column:description"`
	CircuitJSON []byte    `gorm:"column:circuit_json;type:jsonb;not null"`
	UpdatedAt   time.Time `gorm:"column:updated_at;not null"`
}

func (SavedCircuitModel) TableName() string { return "saved_circuits" }

func (m SavedCircuitModel) toDomain() domain.Circuit {
	desc := ""
	if m.Description != nil {
		desc = *m.Description
	}
	payload := make([]byte, len(m.CircuitJSON))
	copy(payload, m.CircuitJSON)
	return domain.Circuit{
		ID:          m.ID,
		UserID:      m.UserID,
		Name:        m.Name,
		Description: desc,
		Payload:     json.RawMessage(payload),
		UpdatedAt:   m.UpdatedAt,
	}
}
