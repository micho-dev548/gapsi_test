package firestore_test

import (
	"context"
	"errors"
	"testing"
	"time"

	adapter "github.com/gapsi-test/backend/internal/adapters/firestore"
	"github.com/gapsi-test/backend/internal/domain"
)

// E03-REQ-09: crear dos veces el mismo sub → ErrAlreadyExists sin sobrescribir.
func TestFirestoreUserRepository_Create(t *testing.T) {
	repo := adapter.NewFirestoreUserRepository(newTestClient(t))
	ctx := context.Background()
	sub := uniqueUserID(t)
	original := domain.User{ID: sub, Nombre: "Ana", Email: "ana@example.com", Foto: "https://example.com/a.png"}

	cases := []struct {
		name    string
		in      domain.User
		wantErr error
	}{
		{"primera vez", original, nil},
		{"segunda vez", domain.User{ID: sub, Nombre: "Otro", Email: "otro@example.com"}, domain.ErrAlreadyExists},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if err := repo.Create(ctx, tc.in); !errors.Is(err, tc.wantErr) {
				t.Fatalf("err = %v, want %v", err, tc.wantErr)
			}
			got, err := repo.Get(ctx, sub)
			if err != nil {
				t.Fatalf("Get: %v", err)
			}
			if got.Nombre != original.Nombre || got.Email != original.Email || got.Foto != original.Foto {
				t.Fatalf("usuario sobrescrito: %+v", got)
			}
			if got.CreadoEn.IsZero() || got.UltimoAcceso.IsZero() {
				t.Fatalf("fechas vacías: %+v", got)
			}
		})
	}
}

func TestFirestoreUserRepository_Get(t *testing.T) {
	repo := adapter.NewFirestoreUserRepository(newTestClient(t))
	ctx := context.Background()
	sub := uniqueUserID(t)
	creado := time.Date(2026, 12, 1, 8, 0, 0, 0, time.UTC)
	if err := repo.Create(ctx, domain.User{ID: sub, Nombre: "Bea", Email: "bea@example.com", CreadoEn: creado}); err != nil {
		t.Fatalf("Create: %v", err)
	}

	cases := []struct {
		name    string
		id      string
		wantErr error
	}{
		{"existente", sub, nil},
		{"inexistente", sub + "-nada", domain.ErrNotFound},
		{"id vacío", "", domain.ErrNotFound},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got, err := repo.Get(ctx, tc.id)
			if !errors.Is(err, tc.wantErr) {
				t.Fatalf("err = %v, want %v", err, tc.wantErr)
			}
			if tc.wantErr == nil && (got.ID != sub || !got.CreadoEn.Equal(creado) || !got.UltimoAcceso.Equal(creado)) {
				t.Fatalf("got %+v", got)
			}
		})
	}
}

func TestFirestoreUserRepository_UpdateUltimoAcceso(t *testing.T) {
	repo := adapter.NewFirestoreUserRepository(newTestClient(t))
	ctx := context.Background()
	sub := uniqueUserID(t)
	creado := time.Date(2026, 12, 1, 8, 0, 0, 0, time.UTC)
	if err := repo.Create(ctx, domain.User{ID: sub, Nombre: "Caro", CreadoEn: creado}); err != nil {
		t.Fatalf("Create: %v", err)
	}
	acceso := time.Date(2026, 12, 12, 9, 15, 0, 0, time.UTC)

	cases := []struct {
		name    string
		id      string
		wantErr error
	}{
		{"existente", sub, nil},
		{"inexistente no se crea", sub + "-nada", domain.ErrNotFound},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if err := repo.UpdateUltimoAcceso(ctx, tc.id, acceso); !errors.Is(err, tc.wantErr) {
				t.Fatalf("err = %v, want %v", err, tc.wantErr)
			}
			got, err := repo.Get(ctx, tc.id)
			if tc.wantErr != nil {
				if !errors.Is(err, domain.ErrNotFound) {
					t.Fatalf("no debe crear el usuario: err = %v", err)
				}
				return
			}
			if err != nil {
				t.Fatalf("Get: %v", err)
			}
			if !got.UltimoAcceso.Equal(acceso) || !got.CreadoEn.Equal(creado) || got.Nombre != "Caro" {
				t.Fatalf("got %+v", got)
			}
		})
	}
}
