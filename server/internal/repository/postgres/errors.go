package postgres

import (
	"errors"

	"github.com/jackc/pgx/v5/pgconn"
	"github.com/pppoond/electzer/server/internal/domain"
	"gorm.io/gorm"
)

// mapError translates GORM and PostgreSQL driver errors into transport-agnostic domain errors.
func mapError(err error) error {
	if err == nil {
		return nil
	}
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return domain.ErrNotFound
	}
	if errors.Is(err, gorm.ErrDuplicatedKey) {
		return domain.ErrConflict
	}

	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) {
		switch pgErr.Code {
		case "23505": // unique_violation
			return domain.ErrConflict
		case "23503", "23514": // foreign_key_violation, check_violation
			return domain.ErrInvalidState
		}
	}
	return err
}
