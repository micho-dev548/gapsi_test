// Package mocks tiene dobles en memoria de los puertos para los tests de casos de uso y handlers.
package mocks

import (
	"context"
	"encoding/base64"
	"fmt"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/gapsi-test/backend/internal/domain"
	"github.com/gapsi-test/backend/internal/ports"
)

// TaskRepository simula ports.TaskRepository en memoria con las mismas reglas que el adaptador
// de Firestore (cursor opaco, orden por creadoEn desc, borrado lógico). Err fuerza un fallo.
type TaskRepository struct {
	mu     sync.Mutex
	tasks  map[string]domain.Task
	nextID int
	Err    error // si no es nil, todas las operaciones lo devuelven
	// WriteErr hace fallar solo SetCompletada y MarkDeleted (la lectura previa funciona).
	WriteErr error
}

var _ ports.TaskRepository = (*TaskRepository)(nil)

// NewTaskRepository crea el mock con tareas precargadas (conservan su ID).
func NewTaskRepository(seed ...domain.Task) *TaskRepository {
	r := &TaskRepository{tasks: map[string]domain.Task{}}
	for _, t := range seed {
		r.tasks[t.ID] = t
	}
	return r
}

// Get devuelve la tarea tal como está guardada (para verificar en los tests).
func (r *TaskRepository) Get(id string) (domain.Task, bool) {
	r.mu.Lock()
	defer r.mu.Unlock()
	t, ok := r.tasks[id]
	return t, ok
}

func (r *TaskRepository) Create(_ context.Context, task domain.Task) (domain.Task, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	if r.Err != nil {
		return domain.Task{}, r.Err
	}
	r.nextID++
	task.ID = fmt.Sprintf("gen-%d", r.nextID) // el id lo genera el repositorio (INV-5)
	if task.CreadoEn.IsZero() {
		task.CreadoEn = time.Now()
	}
	task.CreadoEn = task.CreadoEn.UTC().Truncate(time.Millisecond)
	r.tasks[task.ID] = task
	return task, nil
}

func (r *TaskRepository) FindByID(_ context.Context, id string) (domain.Task, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	if r.Err != nil {
		return domain.Task{}, r.Err
	}
	t, ok := r.tasks[id]
	if !ok {
		return domain.Task{}, domain.ErrNotFound
	}
	return t, nil
}

func (r *TaskRepository) List(_ context.Context, userID, cursor string, limit int) (domain.Page[domain.Task], error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	if r.Err != nil {
		return domain.Page[domain.Task]{}, r.Err
	}
	if limit <= 0 {
		return domain.Page[domain.Task]{}, fmt.Errorf("mock: limit debe ser positivo, llegó %d", limit)
	}
	var mine []domain.Task
	for _, t := range r.tasks {
		if t.UserID == userID && !t.Eliminada {
			mine = append(mine, t)
		}
	}
	slices.SortFunc(mine, func(a, b domain.Task) int {
		if c := b.CreadoEn.Compare(a.CreadoEn); c != 0 {
			return c
		}
		return strings.Compare(b.ID, a.ID) // desempate estable por id
	})
	start := 0
	if cursor != "" {
		raw, err := base64.RawURLEncoding.DecodeString(cursor)
		if err != nil {
			return domain.Page[domain.Task]{}, domain.ErrInvalidCursor
		}
		idx := slices.IndexFunc(mine, func(t domain.Task) bool { return t.ID == string(raw) })
		if idx < 0 {
			return domain.Page[domain.Task]{}, domain.ErrInvalidCursor
		}
		start = idx + 1
	}
	page := domain.Page[domain.Task]{Items: []domain.Task{}}
	end := min(start+limit, len(mine))
	page.Items = append(page.Items, mine[start:end]...)
	if end < len(mine) {
		next := base64.RawURLEncoding.EncodeToString([]byte(mine[end-1].ID))
		page.NextCursor = &next
	}
	return page, nil
}

func (r *TaskRepository) SetCompletada(_ context.Context, id string, completada bool) error {
	return r.update(id, func(t *domain.Task) { t.Completada = completada })
}

func (r *TaskRepository) MarkDeleted(_ context.Context, id string) error {
	return r.update(id, func(t *domain.Task) { t.Eliminada = true })
}

func (r *TaskRepository) update(id string, fn func(*domain.Task)) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	if r.Err != nil {
		return r.Err
	}
	if r.WriteErr != nil {
		return r.WriteErr
	}
	t, ok := r.tasks[id]
	if !ok {
		return domain.ErrNotFound
	}
	fn(&t)
	r.tasks[id] = t
	return nil
}
