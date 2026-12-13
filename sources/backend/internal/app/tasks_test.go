package app_test

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"testing"
	"time"

	"github.com/gapsi-test/backend/internal/app"
	"github.com/gapsi-test/backend/internal/domain"
	"github.com/gapsi-test/backend/internal/ports/mocks"
)

var base = time.Date(2026, 12, 12, 10, 0, 0, 0, time.UTC)

// fixture: u1 tiene 12 tareas vivas (t01 la más vieja), una eliminada (del1); u2 tiene other y otherDel.
func fixture() *mocks.TaskRepository {
	var seed []domain.Task
	for i := 1; i <= 12; i++ {
		seed = append(seed, domain.Task{ID: fmt.Sprintf("t%02d", i), Titulo: "t", UserID: "u1", CreadoEn: base.Add(time.Duration(i) * time.Minute)})
	}
	seed = append(seed,
		domain.Task{ID: "del1", Titulo: "borrada", UserID: "u1", Eliminada: true, CreadoEn: base},
		domain.Task{ID: "other", Titulo: "ajena", UserID: "u2", CreadoEn: base},
		domain.Task{ID: "otherDel", Titulo: "ajena borrada", UserID: "u2", Eliminada: true, CreadoEn: base},
	)
	return mocks.NewTaskRepository(seed...)
}

var errBoom = errors.New("firestore caído")

// E02-REQ-01/02/03
func TestListTasks(t *testing.T) {
	cases := []struct {
		name      string
		limit     int
		cursor    string
		repoErr   error
		wantErr   error
		wantN     int
		wantFirst string
		wantNext  bool
	}{
		{"default 10 con siguiente página", app.DefaultLimit, "", nil, nil, 10, "t12", true},
		{"limit 50 trae todas sin cursor", 50, "", nil, nil, 12, "t12", false},
		{"limit 1", 1, "", nil, nil, 1, "t12", true},
		{"limit 0 inválido", 0, "", nil, domain.ErrValidation, 0, "", false},
		{"limit 51 inválido", 51, "", nil, domain.ErrValidation, 0, "", false},
		{"limit negativo inválido", -1, "", nil, domain.ErrValidation, 0, "", false},
		{"cursor ilegible", 10, "zzz!", nil, domain.ErrInvalidCursor, 0, "", false},
		{"error del repositorio", 10, "", errBoom, errBoom, 0, "", false},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			repo := fixture()
			repo.Err = tc.repoErr
			uc := app.NewTaskUseCases(repo)
			page, err := uc.ListTasks(context.Background(), "u1", tc.cursor, tc.limit)
			if tc.wantErr != nil {
				if !errors.Is(err, tc.wantErr) {
					t.Fatalf("err = %v, want %v", err, tc.wantErr)
				}
				return
			}
			if err != nil {
				t.Fatalf("err = %v", err)
			}
			if len(page.Items) != tc.wantN || page.Items[0].ID != tc.wantFirst {
				t.Fatalf("items = %d (primero %q), want %d (primero %q)", len(page.Items), page.Items[0].ID, tc.wantN, tc.wantFirst)
			}
			if (page.NextCursor != nil) != tc.wantNext {
				t.Fatalf("nextCursor = %v, want presente=%v", page.NextCursor, tc.wantNext)
			}
		})
	}
}

// Recorre dos páginas con el cursor: sin repetir ni perder tareas y sin eliminadas ni ajenas.
func TestListTasks_Pages(t *testing.T) {
	uc := app.NewTaskUseCases(fixture())
	ctx := context.Background()
	p1, err := uc.ListTasks(ctx, "u1", "", 10)
	if err != nil || p1.NextCursor == nil {
		t.Fatalf("página 1: %v, next=%v", err, p1.NextCursor)
	}
	p2, err := uc.ListTasks(ctx, "u1", *p1.NextCursor, 10)
	if err != nil {
		t.Fatalf("página 2: %v", err)
	}
	if len(p2.Items) != 2 || p2.Items[0].ID != "t02" || p2.Items[1].ID != "t01" || p2.NextCursor != nil {
		t.Fatalf("página 2 = %+v", p2)
	}
}

// E02-REQ-04/05, INV-10
func TestCreateTask(t *testing.T) {
	cases := []struct {
		name        string
		titulo      string
		descripcion string
		repoErr     error
		wantErr     error
	}{
		{"válida", "  Comprar pan ", "Integral", nil, nil},
		{"título solo espacios", "   ", "", nil, domain.ErrValidation},
		{"título de 101", strings.Repeat("a", 101), "", nil, domain.ErrValidation},
		{"descripción de 501", "Pan", strings.Repeat("d", 501), nil, domain.ErrValidation},
		{"error del repositorio", "Pan", "", errBoom, errBoom},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			repo := mocks.NewTaskRepository()
			repo.Err = tc.repoErr
			got, err := app.NewTaskUseCases(repo).CreateTask(context.Background(), "u1", tc.titulo, tc.descripcion)
			if tc.wantErr != nil {
				if !errors.Is(err, tc.wantErr) {
					t.Fatalf("err = %v, want %v", err, tc.wantErr)
				}
				return
			}
			if err != nil {
				t.Fatalf("err = %v", err)
			}
			if got.ID == "" || got.Titulo != "Comprar pan" || got.Completada || got.UserID != "u1" || got.CreadoEn.IsZero() {
				t.Fatalf("tarea creada = %+v", got)
			}
			if _, ok := repo.Get(got.ID); !ok {
				t.Fatal("la tarea no quedó guardada")
			}
		})
	}
}

// E02-REQ-06, 08, 09, 10 con el orden 404 → 403 → 410 (AD-7).
func TestToggleTask(t *testing.T) {
	cases := []struct {
		name       string
		userID     string
		id         string
		completada bool
		wantErr    error
	}{
		{"marca completada", "u1", "t01", true, nil},
		{"desmarca", "u1", "t01", false, nil},
		{"no existe", "u1", "nope", true, domain.ErrNotFound},
		{"ajena", "u1", "other", true, domain.ErrForbidden},
		{"ajena y eliminada da 403, no 410", "u1", "otherDel", true, domain.ErrForbidden},
		{"propia eliminada", "u1", "del1", true, domain.ErrTaskDeleted},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			repo := fixture()
			got, err := app.NewTaskUseCases(repo).ToggleTask(context.Background(), tc.userID, tc.id, tc.completada)
			if tc.wantErr != nil {
				if !errors.Is(err, tc.wantErr) {
					t.Fatalf("err = %v, want %v", err, tc.wantErr)
				}
				if stored, ok := repo.Get(tc.id); ok && stored.Completada {
					t.Fatal("no debía modificarse la tarea")
				}
				return
			}
			if err != nil {
				t.Fatalf("err = %v", err)
			}
			stored, _ := repo.Get(tc.id)
			if got.Completada != tc.completada || stored.Completada != tc.completada {
				t.Fatalf("completada devuelta=%v guardada=%v, want %v", got.Completada, stored.Completada, tc.completada)
			}
		})
	}
}

// E02-REQ-07, 08, 09, 10
func TestDeleteTask(t *testing.T) {
	cases := []struct {
		name    string
		id      string
		repoErr error
		wantErr error
	}{
		{"propia", "t05", nil, nil},
		{"no existe", "nope", nil, domain.ErrNotFound},
		{"ajena", "other", nil, domain.ErrForbidden},
		{"ajena y eliminada", "otherDel", nil, domain.ErrForbidden},
		{"propia ya eliminada", "del1", nil, domain.ErrTaskDeleted},
		{"error del repositorio", "t05", errBoom, errBoom},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			repo := fixture()
			repo.Err = tc.repoErr
			uc := app.NewTaskUseCases(repo)
			err := uc.DeleteTask(context.Background(), "u1", tc.id)
			if tc.wantErr != nil {
				if !errors.Is(err, tc.wantErr) {
					t.Fatalf("err = %v, want %v", err, tc.wantErr)
				}
				if tc.id == "other" {
					if stored, _ := repo.Get("other"); stored.Eliminada {
						t.Fatal("se eliminó una tarea ajena")
					}
				}
				return
			}
			if err != nil {
				t.Fatalf("err = %v", err)
			}
			if stored, _ := repo.Get(tc.id); !stored.Eliminada {
				t.Fatal("no quedó marcada como eliminada")
			}
			// Ya no aparece en el listado.
			page, _ := uc.ListTasks(context.Background(), "u1", "", 50)
			for _, it := range page.Items {
				if it.ID == tc.id {
					t.Fatal("la tarea eliminada sigue en el listado")
				}
			}
		})
	}
}

// Si falla la escritura después de validar la tarea, el error se propaga (toggle y delete).
func TestTaskWriteErrors(t *testing.T) {
	cases := []struct {
		name string
		run  func(uc *app.TaskUseCases) error
	}{
		{"toggle", func(uc *app.TaskUseCases) error {
			_, err := uc.ToggleTask(context.Background(), "u1", "t01", true)
			return err
		}},
		{"delete", func(uc *app.TaskUseCases) error { return uc.DeleteTask(context.Background(), "u1", "t01") }},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			repo := fixture()
			repo.WriteErr = errBoom
			if err := tc.run(app.NewTaskUseCases(repo)); !errors.Is(err, errBoom) {
				t.Fatalf("err = %v, want %v", err, errBoom)
			}
		})
	}
}
