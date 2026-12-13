package firestore

import (
	"context"
	"fmt"
	"time"

	fsdk "cloud.google.com/go/firestore"

	"github.com/gapsi-test/backend/internal/domain"
	"github.com/gapsi-test/backend/internal/ports"
)

// taskDoc es la forma del documento en la colección tasks (campos en español).
type taskDoc struct {
	Titulo      string    `firestore:"titulo"`
	Descripcion string    `firestore:"descripcion"`
	Completada  bool      `firestore:"completada"`
	Eliminada   bool      `firestore:"eliminada"`
	UserID      string    `firestore:"userId"`
	CreadoEn    time.Time `firestore:"creadoEn"`
}

func (d taskDoc) toDomain(id string) domain.Task {
	return domain.Task{
		ID:          id,
		Titulo:      d.Titulo,
		Descripcion: d.Descripcion,
		Completada:  d.Completada,
		Eliminada:   d.Eliminada,
		UserID:      d.UserID,
		CreadoEn:    d.CreadoEn.UTC(),
	}
}

// PATTERN: Repository — FirestoreTaskRepository es el adaptador de ports.TaskRepository;
// encapsula consultas, cursor y borrado lógico para que los casos de uso no conozcan Firestore.
type FirestoreTaskRepository struct {
	col *fsdk.CollectionRef
}

var _ ports.TaskRepository = (*FirestoreTaskRepository)(nil)

// NewFirestoreTaskRepository crea el repositorio sobre la colección tasks.
func NewFirestoreTaskRepository(client *fsdk.Client) *FirestoreTaskRepository {
	return &FirestoreTaskRepository{col: client.Collection(tasksCollection)}
}

// Create genera el id con NewDoc (INV-5) e ignora el que traiga la tarea.
func (r *FirestoreTaskRepository) Create(ctx context.Context, task domain.Task) (domain.Task, error) {
	creadoEn := task.CreadoEn
	if creadoEn.IsZero() {
		creadoEn = time.Now()
	}
	// Precisión de milisegundos: la misma que expone la API en ISO 8601.
	creadoEn = creadoEn.UTC().Truncate(time.Millisecond)

	doc := taskDoc{
		Titulo:      task.Titulo,
		Descripcion: task.Descripcion,
		Completada:  task.Completada,
		Eliminada:   task.Eliminada,
		UserID:      task.UserID,
		CreadoEn:    creadoEn,
	}
	ref := r.col.NewDoc()
	if _, err := ref.Create(ctx, doc); err != nil {
		return domain.Task{}, fmt.Errorf("firestore: crear tarea: %w", err)
	}
	return doc.toDomain(ref.ID), nil
}

// FindByID lee la tarea sin filtrar por dueño ni por eliminada (AD-7).
func (r *FirestoreTaskRepository) FindByID(ctx context.Context, id string) (domain.Task, error) {
	if !validDocID(id) {
		return domain.Task{}, domain.ErrNotFound
	}
	snap, err := r.col.Doc(id).Get(ctx)
	if isNotFound(err) {
		return domain.Task{}, domain.ErrNotFound
	}
	if err != nil {
		return domain.Task{}, fmt.Errorf("firestore: leer tarea: %w", err)
	}
	var doc taskDoc
	if err := snap.DataTo(&doc); err != nil {
		return domain.Task{}, fmt.Errorf("firestore: decodificar tarea: %w", err)
	}
	return doc.toDomain(snap.Ref.ID), nil
}

// List pagina con startAfter + limit (INV-6, AD-8): userId == X, eliminada == false, creadoEn desc.
func (r *FirestoreTaskRepository) List(ctx context.Context, userID, cursor string, limit int) (domain.Page[domain.Task], error) {
	if limit <= 0 {
		return domain.Page[domain.Task]{}, fmt.Errorf("firestore: limit debe ser positivo, llegó %d", limit)
	}
	q := r.col.
		Where("userId", "==", userID).
		Where("eliminada", "==", false).
		OrderBy("creadoEn", fsdk.Desc)

	if cursor != "" {
		after, err := r.cursorSnapshot(ctx, userID, cursor)
		if err != nil {
			return domain.Page[domain.Task]{}, err
		}
		// Con el snapshot el SDK desempata por id, así no se pierden tareas con el mismo creadoEn.
		q = q.StartAfter(after)
	}

	// Se pide uno extra para saber si hay otra página sin hacer una consulta adicional.
	snaps, err := q.Limit(limit + 1).Documents(ctx).GetAll()
	if err != nil {
		return domain.Page[domain.Task]{}, fmt.Errorf("firestore: listar tareas: %w", err)
	}

	page := domain.Page[domain.Task]{Items: make([]domain.Task, 0, min(len(snaps), limit))}
	for i, snap := range snaps {
		if i == limit {
			next := encodeCursor(snaps[limit-1].Ref.ID)
			page.NextCursor = &next
			break
		}
		var doc taskDoc
		if err := snap.DataTo(&doc); err != nil {
			return domain.Page[domain.Task]{}, fmt.Errorf("firestore: decodificar tarea: %w", err)
		}
		page.Items = append(page.Items, doc.toDomain(snap.Ref.ID))
	}
	return page, nil
}

// cursorSnapshot resuelve el cursor al documento del que se parte; ilegible, inexistente
// o de otro usuario → ErrInvalidCursor (AD-4).
func (r *FirestoreTaskRepository) cursorSnapshot(ctx context.Context, userID, cursor string) (*fsdk.DocumentSnapshot, error) {
	id, err := decodeCursor(cursor)
	if err != nil {
		return nil, err
	}
	snap, err := r.col.Doc(id).Get(ctx)
	if isNotFound(err) {
		return nil, domain.ErrInvalidCursor
	}
	if err != nil {
		return nil, fmt.Errorf("firestore: leer cursor: %w", err)
	}
	owner, err := snap.DataAt("userId")
	if err != nil || owner != userID {
		return nil, domain.ErrInvalidCursor
	}
	return snap, nil
}

// SetCompletada actualiza solo el campo completada.
func (r *FirestoreTaskRepository) SetCompletada(ctx context.Context, id string, completada bool) error {
	return r.update(ctx, id, "completada", completada)
}

// MarkDeleted hace el borrado lógico; nunca borra el documento (INV-7).
func (r *FirestoreTaskRepository) MarkDeleted(ctx context.Context, id string) error {
	return r.update(ctx, id, "eliminada", true)
}

// update cambia un campo; Update de Firestore falla con NotFound si el documento no existe.
func (r *FirestoreTaskRepository) update(ctx context.Context, id, field string, value any) error {
	if !validDocID(id) {
		return domain.ErrNotFound
	}
	_, err := r.col.Doc(id).Update(ctx, []fsdk.Update{{Path: field, Value: value}})
	if isNotFound(err) {
		return domain.ErrNotFound
	}
	if err != nil {
		return fmt.Errorf("firestore: actualizar %s: %w", field, err)
	}
	return nil
}
