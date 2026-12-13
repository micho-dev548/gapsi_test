// Package ports define los puertos de salida que implementan los adaptadores.
package ports

import (
	"context"
	"time"

	"github.com/gapsi-test/backend/internal/domain"
)

// PATTERN: Repository — los casos de uso dependen de esta interfaz y no de Firestore,
// así se prueban con un mock y el almacenamiento se puede cambiar sin tocar el dominio.
type TaskRepository interface {
	// Create ignora task.ID, genera uno nuevo y guarda CreadoEn (si viene en cero usa la hora actual UTC).
	// Devuelve la tarea tal como quedó guardada.
	Create(ctx context.Context, task domain.Task) (domain.Task, error)
	// FindByID no filtra por usuario ni por eliminada (AD-7): el caso de uso decide 404/403/410.
	// Si no existe devuelve domain.ErrNotFound.
	FindByID(ctx context.Context, id string) (domain.Task, error)
	// List devuelve las tareas no eliminadas de userID, por creadoEn desc, desde cursor ("" = inicio).
	// limit debe ser > 0 (el caso de uso valida el rango 1–50). Cursor ilegible, inexistente o
	// de otro usuario → domain.ErrInvalidCursor.
	List(ctx context.Context, userID, cursor string, limit int) (domain.Page[domain.Task], error)
	// SetCompletada fija completada; si la tarea no existe devuelve domain.ErrNotFound.
	SetCompletada(ctx context.Context, id string, completada bool) error
	// MarkDeleted hace el borrado lógico (eliminada = true, INV-7); si no existe devuelve domain.ErrNotFound.
	MarkDeleted(ctx context.Context, id string) error
}

// PATTERN: Repository — aísla el almacenamiento de usuarios de los casos de uso de acceso.
type UserRepository interface {
	// Create guarda el usuario con id = sub. Si ya existe devuelve domain.ErrAlreadyExists
	// sin sobrescribirlo. CreadoEn y UltimoAcceso en cero se llenan con la hora actual UTC.
	Create(ctx context.Context, user domain.User) error
	// Get devuelve el usuario o domain.ErrNotFound.
	Get(ctx context.Context, id string) (domain.User, error)
	// UpdateUltimoAcceso actualiza ultimoAcceso; si no existe devuelve domain.ErrNotFound (no crea).
	UpdateUltimoAcceso(ctx context.Context, id string, at time.Time) error
}
