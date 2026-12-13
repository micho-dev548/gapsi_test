package mocks

import (
	"context"
	"sync"
	"time"

	"github.com/gapsi-test/backend/internal/domain"
	"github.com/gapsi-test/backend/internal/ports"
)

// UserRepository simula ports.UserRepository en memoria con las mismas reglas que el adaptador
// de Firestore (create-if-absent, fechas truncadas a ms). Err fuerza un fallo; Creates cuenta altas.
type UserRepository struct {
	mu    sync.Mutex
	users map[string]domain.User
	Err   error // si no es nil, todas las operaciones lo devuelven
	// UpdateErr hace fallar solo UpdateUltimoAcceso.
	UpdateErr error
	Creates   int // altas efectivas (sin contar los "ya existe")
}

var _ ports.UserRepository = (*UserRepository)(nil)

// NewUserRepository crea el mock con usuarios precargados.
func NewUserRepository(seed ...domain.User) *UserRepository {
	r := &UserRepository{users: map[string]domain.User{}}
	for _, u := range seed {
		r.users[u.ID] = u
	}
	return r
}

// Stored devuelve el usuario guardado (para verificar en los tests).
func (r *UserRepository) Stored(id string) (domain.User, bool) {
	r.mu.Lock()
	defer r.mu.Unlock()
	u, ok := r.users[id]
	return u, ok
}

func (r *UserRepository) Create(_ context.Context, user domain.User) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	if r.Err != nil {
		return r.Err
	}
	if _, ok := r.users[user.ID]; ok {
		return domain.ErrAlreadyExists
	}
	if user.CreadoEn.IsZero() {
		user.CreadoEn = time.Now()
	}
	if user.UltimoAcceso.IsZero() {
		user.UltimoAcceso = user.CreadoEn
	}
	user.CreadoEn = user.CreadoEn.UTC().Truncate(time.Millisecond)
	user.UltimoAcceso = user.UltimoAcceso.UTC().Truncate(time.Millisecond)
	r.users[user.ID] = user
	r.Creates++
	return nil
}

func (r *UserRepository) Get(_ context.Context, id string) (domain.User, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	if r.Err != nil {
		return domain.User{}, r.Err
	}
	u, ok := r.users[id]
	if !ok {
		return domain.User{}, domain.ErrNotFound
	}
	return u, nil
}

func (r *UserRepository) UpdateUltimoAcceso(_ context.Context, id string, at time.Time) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	if r.Err != nil {
		return r.Err
	}
	if r.UpdateErr != nil {
		return r.UpdateErr
	}
	u, ok := r.users[id]
	if !ok {
		return domain.ErrNotFound
	}
	u.UltimoAcceso = at.UTC().Truncate(time.Millisecond)
	r.users[id] = u
	return nil
}
