package firestore_test

import (
	"context"
	"encoding/base64"
	"errors"
	"fmt"
	"testing"
	"time"

	adapter "github.com/gapsi-test/backend/internal/adapters/firestore"
	"github.com/gapsi-test/backend/internal/domain"
)

// seedTask crea una tarea con creadoEn controlado para ordenar de forma determinista.
func seedTask(t *testing.T, repo *adapter.FirestoreTaskRepository, userID string, creadoEn time.Time) domain.Task {
	t.Helper()
	task, err := repo.Create(context.Background(), domain.Task{
		Titulo:   "tarea " + creadoEn.Format(time.RFC3339Nano),
		UserID:   userID,
		CreadoEn: creadoEn,
	})
	if err != nil {
		t.Fatalf("Create: %v", err)
	}
	return task
}

// E03-REQ-04: el id lo genera Firestore y se guarda creadoEn.
func TestFirestoreTaskRepository_Create(t *testing.T) {
	client := newTestClient(t)
	repo := adapter.NewFirestoreTaskRepository(client)
	ctx := context.Background()
	fixed := time.Date(2026, 12, 12, 10, 30, 0, 123_456_789, time.UTC)

	cases := []struct {
		name         string
		clientID     string
		creadoEn     time.Time
		wantCreadoEn time.Time // cero = solo se exige que no sea cero
	}{
		{"id del cliente se ignora", "id-del-cliente", fixed, fixed.Truncate(time.Millisecond)},
		{"sin id y sin fecha", "", time.Time{}, time.Time{}},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			userID := uniqueUserID(t)
			in := domain.Task{ID: tc.clientID, Titulo: "Comprar pan", Descripcion: "Integral", UserID: userID, CreadoEn: tc.creadoEn}

			got, err := repo.Create(ctx, in)
			if err != nil {
				t.Fatalf("Create: %v", err)
			}
			if got.ID == "" || got.ID == tc.clientID {
				t.Fatalf("ID = %q: debe generarlo Firestore (cliente envió %q)", got.ID, tc.clientID)
			}
			if got.CreadoEn.IsZero() {
				t.Fatal("CreadoEn vacío")
			}
			if !tc.wantCreadoEn.IsZero() && !got.CreadoEn.Equal(tc.wantCreadoEn) {
				t.Fatalf("CreadoEn = %v, want %v", got.CreadoEn, tc.wantCreadoEn)
			}

			// Lo guardado coincide con lo devuelto.
			stored, err := repo.FindByID(ctx, got.ID)
			if err != nil {
				t.Fatalf("FindByID: %v", err)
			}
			if stored != got {
				t.Fatalf("guardado %+v, devuelto %+v", stored, got)
			}
			if stored.Completada || stored.Eliminada {
				t.Fatalf("valores por defecto incorrectos: %+v", stored)
			}
		})
	}
}

// E03-REQ-05/06: 25 tareas, limit 10 → 10/10/5, sin eliminadas, orden creadoEn desc.
func TestFirestoreTaskRepository_ListPagination(t *testing.T) {
	client := newTestClient(t)
	repo := adapter.NewFirestoreTaskRepository(client)
	ctx := context.Background()
	userID := uniqueUserID(t)
	base := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)

	visible := map[string]bool{}
	for i := range 25 {
		visible[seedTask(t, repo, userID, base.Add(time.Duration(i)*time.Minute)).ID] = true
	}
	// Eliminadas intercaladas: no deben aparecer.
	for i := range 3 {
		del := seedTask(t, repo, userID, base.Add(time.Duration(i)*time.Minute+30*time.Second))
		if err := repo.MarkDeleted(ctx, del.ID); err != nil {
			t.Fatalf("MarkDeleted: %v", err)
		}
	}
	// Tarea de otro usuario: tampoco debe aparecer (INV-1).
	seedTask(t, repo, uniqueUserID(t)+"-otro", base.Add(time.Hour))

	wantSizes := []int{10, 10, 5}
	seen := map[string]bool{}
	var prev time.Time
	cursor := ""
	for page, want := range wantSizes {
		got, err := repo.List(ctx, userID, cursor, 10)
		if err != nil {
			t.Fatalf("página %d: %v", page+1, err)
		}
		if len(got.Items) != want {
			t.Fatalf("página %d: %d items, want %d", page+1, len(got.Items), want)
		}
		for _, it := range got.Items {
			if !visible[it.ID] || seen[it.ID] {
				t.Fatalf("página %d: item inesperado o repetido %s", page+1, it.ID)
			}
			if it.UserID != userID || it.Eliminada {
				t.Fatalf("página %d: item ajeno o eliminado %+v", page+1, it)
			}
			if !prev.IsZero() && !it.CreadoEn.Before(prev) {
				t.Fatalf("orden incorrecto: %v después de %v", it.CreadoEn, prev)
			}
			prev = it.CreadoEn
			seen[it.ID] = true
		}
		last := page == len(wantSizes)-1
		if last && got.NextCursor != nil {
			t.Fatalf("última página: nextCursor = %q, want nil", *got.NextCursor)
		}
		if !last {
			if got.NextCursor == nil {
				t.Fatalf("página %d: nextCursor nil", page+1)
			}
			cursor = *got.NextCursor
		}
	}
	if len(seen) != 25 {
		t.Fatalf("vistas %d tareas, want 25", len(seen))
	}
}

func TestFirestoreTaskRepository_ListEmpty(t *testing.T) {
	repo := adapter.NewFirestoreTaskRepository(newTestClient(t))
	got, err := repo.List(context.Background(), uniqueUserID(t), "", 10)
	if err != nil {
		t.Fatalf("List: %v", err)
	}
	if len(got.Items) != 0 || got.NextCursor != nil {
		t.Fatalf("got %+v, want página vacía", got)
	}
}

// E03-REQ-06b: cursor ilegible, inexistente o ajeno → ErrInvalidCursor.
func TestFirestoreTaskRepository_ListInvalidCursor(t *testing.T) {
	client := newTestClient(t)
	repo := adapter.NewFirestoreTaskRepository(client)
	ctx := context.Background()
	userID := uniqueUserID(t)
	ajena := seedTask(t, repo, userID+"-otro", time.Now())
	enc := base64.RawURLEncoding.EncodeToString

	cases := []struct {
		name   string
		cursor string
	}{
		{"zzz", "zzz"},
		{"no base64", "%%%"},
		{"documento inexistente", enc([]byte("no-existe-" + userID))},
		{"documento de otro usuario", enc([]byte(ajena.ID))},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			_, err := repo.List(ctx, userID, tc.cursor, 10)
			if !errors.Is(err, domain.ErrInvalidCursor) {
				t.Fatalf("err = %v, want ErrInvalidCursor", err)
			}
		})
	}
}

func TestFirestoreTaskRepository_ListInvalidLimit(t *testing.T) {
	repo := adapter.NewFirestoreTaskRepository(newTestClient(t))
	for _, limit := range []int{0, -1} {
		t.Run(fmt.Sprint(limit), func(t *testing.T) {
			if _, err := repo.List(context.Background(), uniqueUserID(t), "", limit); err == nil {
				t.Fatal("se esperaba error con limit no positivo")
			}
		})
	}
}

// E03-REQ-07: FindByID no filtra por usuario ni por eliminada (AD-7).
func TestFirestoreTaskRepository_FindByID(t *testing.T) {
	client := newTestClient(t)
	repo := adapter.NewFirestoreTaskRepository(client)
	ctx := context.Background()
	otro := uniqueUserID(t) + "-otro"
	ajena := seedTask(t, repo, otro, time.Now())
	eliminada := seedTask(t, repo, otro, time.Now())
	if err := repo.MarkDeleted(ctx, eliminada.ID); err != nil {
		t.Fatalf("MarkDeleted: %v", err)
	}

	cases := []struct {
		name          string
		id            string
		wantErr       error
		wantUserID    string
		wantEliminada bool
	}{
		{"tarea de otro usuario", ajena.ID, nil, otro, false},
		{"tarea eliminada", eliminada.ID, nil, otro, true},
		{"inexistente", "no-existe-" + otro, domain.ErrNotFound, "", false},
		{"id vacío", "", domain.ErrNotFound, "", false},
		{"id con barra", "a/b", domain.ErrNotFound, "", false},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got, err := repo.FindByID(ctx, tc.id)
			if !errors.Is(err, tc.wantErr) {
				t.Fatalf("err = %v, want %v", err, tc.wantErr)
			}
			if tc.wantErr != nil {
				return
			}
			if got.ID != tc.id || got.UserID != tc.wantUserID || got.Eliminada != tc.wantEliminada {
				t.Fatalf("got %+v", got)
			}
		})
	}
}

func TestFirestoreTaskRepository_SetCompletada(t *testing.T) {
	client := newTestClient(t)
	repo := adapter.NewFirestoreTaskRepository(client)
	ctx := context.Background()
	task := seedTask(t, repo, uniqueUserID(t), time.Now())

	cases := []struct {
		name       string
		id         string
		completada bool
		wantErr    error
	}{
		{"marcar completada", task.ID, true, nil},
		{"desmarcar", task.ID, false, nil},
		{"inexistente", "no-existe-" + task.ID, true, domain.ErrNotFound},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			err := repo.SetCompletada(ctx, tc.id, tc.completada)
			if !errors.Is(err, tc.wantErr) {
				t.Fatalf("err = %v, want %v", err, tc.wantErr)
			}
			if tc.wantErr != nil {
				return
			}
			got, err := repo.FindByID(ctx, tc.id)
			if err != nil {
				t.Fatalf("FindByID: %v", err)
			}
			if got.Completada != tc.completada || got.Titulo != task.Titulo {
				t.Fatalf("got %+v", got)
			}
		})
	}
}

// E03-REQ-08: borrado lógico; el documento sigue existiendo.
func TestFirestoreTaskRepository_MarkDeleted(t *testing.T) {
	client := newTestClient(t)
	repo := adapter.NewFirestoreTaskRepository(client)
	ctx := context.Background()
	task := seedTask(t, repo, uniqueUserID(t), time.Now())

	cases := []struct {
		name    string
		id      string
		wantErr error
	}{
		{"existente", task.ID, nil},
		{"idempotente", task.ID, nil},
		{"inexistente", "no-existe-" + task.ID, domain.ErrNotFound},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			err := repo.MarkDeleted(ctx, tc.id)
			if !errors.Is(err, tc.wantErr) {
				t.Fatalf("err = %v, want %v", err, tc.wantErr)
			}
			if tc.wantErr != nil {
				return
			}
			// Se lee el documento crudo para comprobar que no hubo delete físico.
			snap, err := client.Collection("tasks").Doc(tc.id).Get(ctx)
			if err != nil {
				t.Fatalf("el documento debe existir: %v", err)
			}
			if v, _ := snap.DataAt("eliminada"); v != true {
				t.Fatalf("eliminada = %v, want true", v)
			}
			if v, _ := snap.DataAt("titulo"); v != task.Titulo {
				t.Fatalf("titulo = %v: el resto del documento debe conservarse", v)
			}
		})
	}
}
