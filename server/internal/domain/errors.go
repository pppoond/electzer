package domain

import (
	"errors"
	"fmt"
	"strings"
)

var (
	ErrNotFound        = errors.New("resource not found")
	ErrConflict        = errors.New("resource already exists")
	ErrInvalidState    = errors.New("invalid state")
	ErrUnauthenticated = errors.New("unauthenticated")
	ErrForbidden       = errors.New("forbidden")
)

type FieldViolation struct {
	Field   string `json:"field"`
	Message string `json:"message"`
}

// FieldError carries per-field validation failures from usecases to delivery layers.
type FieldError struct {
	Message string
	Fields  []FieldViolation
}

func (e *FieldError) Error() string {
	if e.Message != "" {
		return e.Message
	}
	parts := make([]string, 0, len(e.Fields))
	for _, f := range e.Fields {
		parts = append(parts, fmt.Sprintf("%s: %s", f.Field, f.Message))
	}
	return strings.Join(parts, "; ")
}

func NewFieldError(message string, fields ...FieldViolation) *FieldError {
	return &FieldError{Message: message, Fields: fields}
}
