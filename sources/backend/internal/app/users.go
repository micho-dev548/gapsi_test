package app

import (
	"context"
	"errors"
	"strings"
	"time"

	"github.com/gapsi-test/backend/internal/domain"
	"github.com/gapsi-test/backend/internal/ports"
)

// UserUseCases agrupa los casos de uso de acceso: EnsureUser, Login y Register (AD-6).
type UserUseCases struct {
	repo ports.UserRepository
	// Now da la hora actual; los tests la fijan para comparar fechas.
	Now func() time.Time
}

// NewUserUseCases recibe el repositorio por inyección (en main o en los tests).
func NewUserUseCases(repo ports.UserRepository) *UserUseCases {
	return &UserUseCases{repo: repo, Now: time.Now}
}

// EnsureUser crea el usuario si no existe (id = sub, AD-10). "Ya existe" no es error (E01-REQ-09).
func (uc *UserUseCases) EnsureUser(ctx context.Context, user domain.User) error {
	_, err := uc.create(ctx, user)
	if errors.Is(err, domain.ErrAlreadyExists) {
		return nil
	}
	return err
}

// Register crea el usuario; si ya existe devuelve domain.ErrAlreadyExists (409, E01-REQ-07/08).
func (uc *UserUseCases) Register(ctx context.Context, user domain.User) (domain.User, error) {
	return uc.create(ctx, user)
}

// Login registra al usuario si hace falta y actualiza ultimoAcceso (E01-REQ-06).
func (uc *UserUseCases) Login(ctx context.Context, user domain.User) (domain.User, error) {
	created, err := uc.create(ctx, user)
	if err == nil {
		return created, nil // recién creado: ultimoAcceso ya es ahora
	}
	if !errors.Is(err, domain.ErrAlreadyExists) {
		return domain.User{}, err
	}
	if err := uc.repo.UpdateUltimoAcceso(ctx, user.ID, uc.Now()); err != nil {
		return domain.User{}, err
	}
	return uc.repo.Get(ctx, user.ID)
}

// create valida el id y guarda con creadoEn = ultimoAcceso = ahora (UTC, ms).
func (uc *UserUseCases) create(ctx context.Context, user domain.User) (domain.User, error) {
	if strings.TrimSpace(user.ID) == "" {
		return domain.User{}, domain.NewValidationError("falta el id del usuario")
	}
	now := uc.Now().UTC().Truncate(time.Millisecond)
	user.CreadoEn, user.UltimoAcceso = now, now
	if err := uc.repo.Create(ctx, user); err != nil {
		return domain.User{}, err
	}
	return user, nil
}
