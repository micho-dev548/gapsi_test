// Package app contiene los casos de uso; depende solo del dominio y de los puertos.
package app

import (
	"context"
	"fmt"

	"github.com/gapsi-test/backend/internal/domain"
	"github.com/gapsi-test/backend/internal/ports"
)

// Rango y valor por defecto de limit en el listado (convenciones de paginación).
const (
	DefaultLimit = 10
	MaxLimit     = 50
)

// TaskUseCases agrupa los casos de uso de tareas: ListTasks, CreateTask, ToggleTask y DeleteTask.
type TaskUseCases struct {
	repo ports.TaskRepository
}

// NewTaskUseCases recibe el repositorio por inyección (en main o en los tests).
func NewTaskUseCases(repo ports.TaskRepository) *TaskUseCases {
	return &TaskUseCases{repo: repo}
}

// ListTasks devuelve una página de las tareas vivas del usuario, más nuevas primero (E02-REQ-01..03).
func (uc *TaskUseCases) ListTasks(ctx context.Context, userID, cursor string, limit int) (domain.Page[domain.Task], error) {
	if limit < 1 || limit > MaxLimit {
		return domain.Page[domain.Task]{}, domain.NewValidationError(fmt.Sprintf("limit debe estar entre 1 y %d", MaxLimit))
	}
	return uc.repo.List(ctx, userID, cursor, limit)
}

// CreateTask valida con la Factory y guarda; el id lo genera el repositorio (E02-REQ-04/05, INV-5).
func (uc *TaskUseCases) CreateTask(ctx context.Context, userID, titulo, descripcion string) (domain.Task, error) {
	task, err := domain.NewTask(userID, titulo, descripcion)
	if err != nil {
		return domain.Task{}, err
	}
	return uc.repo.Create(ctx, task)
}

// ToggleTask fija completada en una tarea propia y viva, y la devuelve (E02-REQ-06).
func (uc *TaskUseCases) ToggleTask(ctx context.Context, userID, id string, completada bool) (domain.Task, error) {
	task, err := uc.ownedTask(ctx, userID, id)
	if err != nil {
		return domain.Task{}, err
	}
	if err := uc.repo.SetCompletada(ctx, id, completada); err != nil {
		return domain.Task{}, err
	}
	task.Completada = completada
	return task, nil
}

// DeleteTask hace el borrado lógico de una tarea propia y viva (E02-REQ-07, INV-2, INV-7).
func (uc *TaskUseCases) DeleteTask(ctx context.Context, userID, id string) error {
	if _, err := uc.ownedTask(ctx, userID, id); err != nil {
		return err
	}
	return uc.repo.MarkDeleted(ctx, id)
}

// ownedTask aplica el orden de decisión de AD-7: no existe → 404, otro dueño → 403, eliminada → 410.
func (uc *TaskUseCases) ownedTask(ctx context.Context, userID, id string) (domain.Task, error) {
	task, err := uc.repo.FindByID(ctx, id)
	if err != nil {
		return domain.Task{}, err
	}
	if task.UserID != userID {
		return domain.Task{}, domain.ErrForbidden
	}
	if task.Eliminada {
		return domain.Task{}, domain.ErrTaskDeleted
	}
	return task, nil
}
