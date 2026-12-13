package app_test

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/gapsi-test/backend/internal/app"
	"github.com/gapsi-test/backend/internal/domain"
	"github.com/gapsi-test/backend/internal/ports/mocks"
)

var (
	ayer = time.Date(2026, 12, 11, 8, 0, 0, 0, time.UTC)
	hoy  = time.Date(2026, 12, 12, 10, 30, 0, 0, time.UTC)
)

// existente: usuario ya registrado ayer.
var existente = domain.User{ID: "u1", Nombre: "Ana", Email: "ana@example.com", Foto: "https://foto/ana", CreadoEn: ayer, UltimoAcceso: ayer}

func newUsers(repo *mocks.UserRepository) *app.UserUseCases {
	uc := app.NewUserUseCases(repo)
	uc.Now = func() time.Time { return hoy }
	return uc
}

// AD-6: EnsureUser crea si no existe; "ya existe" no es error y no sobrescribe.
func TestEnsureUser(t *testing.T) {
	cases := []struct {
		name        string
		in          domain.User
		repoErr     error
		wantErr     error
		wantCreates int
		wantNombre  string
	}{
		{"usuario nuevo se crea", domain.User{ID: "nuevo", Nombre: "Beto", Email: "b@example.com"}, nil, nil, 1, "Beto"},
		{"usuario existente no es error ni se sobrescribe", domain.User{ID: "u1", Nombre: "Otro nombre"}, nil, nil, 0, "Ana"},
		{"id vacío es validación", domain.User{ID: "  "}, nil, domain.ErrValidation, 0, ""},
		{"error del repositorio se propaga", domain.User{ID: "nuevo"}, errBoom, errBoom, 0, ""},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			repo := mocks.NewUserRepository(existente)
			repo.Err = tc.repoErr
			err := newUsers(repo).EnsureUser(context.Background(), tc.in)
			if !errors.Is(err, tc.wantErr) {
				t.Fatalf("err = %v, want %v", err, tc.wantErr)
			}
			if repo.Creates != tc.wantCreates {
				t.Fatalf("creates = %d, want %d", repo.Creates, tc.wantCreates)
			}
			if tc.wantErr != nil {
				return
			}
			u, _ := repo.Stored(tc.in.ID)
			if u.Nombre != tc.wantNombre {
				t.Fatalf("nombre = %q, want %q", u.Nombre, tc.wantNombre)
			}
		})
	}
}

// Idempotencia: varias llamadas dejan un solo usuario y una sola alta.
func TestEnsureUser_Idempotente(t *testing.T) {
	repo := mocks.NewUserRepository()
	uc := newUsers(repo)
	for range 3 {
		if err := uc.EnsureUser(context.Background(), domain.User{ID: "nuevo"}); err != nil {
			t.Fatalf("err = %v", err)
		}
	}
	if repo.Creates != 1 {
		t.Fatalf("creates = %d, want 1", repo.Creates)
	}
}

// E01-REQ-07/08: 201 la primera vez (usuario devuelto), luego ALREADY_REGISTERED.
func TestRegister(t *testing.T) {
	cases := []struct {
		name    string
		in      domain.User
		repoErr error
		wantErr error
	}{
		{"usuario nuevo", domain.User{ID: "nuevo", Nombre: "Beto", Email: "b@example.com", Foto: "https://foto/b"}, nil, nil},
		{"usuario existente da ya registrado", domain.User{ID: "u1"}, nil, domain.ErrAlreadyExists},
		{"id vacío es validación", domain.User{ID: ""}, nil, domain.ErrValidation},
		{"error del repositorio se propaga", domain.User{ID: "nuevo"}, errBoom, errBoom},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			repo := mocks.NewUserRepository(existente)
			repo.Err = tc.repoErr
			got, err := newUsers(repo).Register(context.Background(), tc.in)
			if !errors.Is(err, tc.wantErr) {
				t.Fatalf("err = %v, want %v", err, tc.wantErr)
			}
			if tc.wantErr != nil {
				return
			}
			want := tc.in
			want.CreadoEn, want.UltimoAcceso = hoy, hoy
			if got != want {
				t.Fatalf("usuario = %+v, want %+v", got, want)
			}
			if stored, _ := repo.Stored(tc.in.ID); stored != want {
				t.Fatalf("guardado = %+v, want %+v", stored, want)
			}
		})
	}
}

// Dos registros seguidos: 201 y luego 409.
func TestRegister_DosVeces(t *testing.T) {
	uc := newUsers(mocks.NewUserRepository())
	if _, err := uc.Register(context.Background(), domain.User{ID: "nuevo"}); err != nil {
		t.Fatalf("primer registro: %v", err)
	}
	if _, err := uc.Register(context.Background(), domain.User{ID: "nuevo"}); !errors.Is(err, domain.ErrAlreadyExists) {
		t.Fatalf("segundo registro: err = %v, want ErrAlreadyExists", err)
	}
}

// E01-REQ-06: Login registra si hace falta y deja ultimoAcceso = ahora.
func TestLogin(t *testing.T) {
	cases := []struct {
		name         string
		in           domain.User
		repoErr      error
		wantErr      error
		wantCreadoEn time.Time
		wantNombre   string
	}{
		{"usuario nuevo se registra", domain.User{ID: "nuevo", Nombre: "Beto"}, nil, nil, hoy, "Beto"},
		{"usuario existente actualiza ultimoAcceso", domain.User{ID: "u1", Nombre: "Otro"}, nil, nil, ayer, "Ana"},
		{"id vacío es validación", domain.User{}, nil, domain.ErrValidation, time.Time{}, ""},
		{"error del repositorio se propaga", domain.User{ID: "u1"}, errBoom, errBoom, time.Time{}, ""},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			repo := mocks.NewUserRepository(existente)
			repo.Err = tc.repoErr
			got, err := newUsers(repo).Login(context.Background(), tc.in)
			if !errors.Is(err, tc.wantErr) {
				t.Fatalf("err = %v, want %v", err, tc.wantErr)
			}
			if tc.wantErr != nil {
				return
			}
			if !got.UltimoAcceso.Equal(hoy) || !got.CreadoEn.Equal(tc.wantCreadoEn) || got.Nombre != tc.wantNombre {
				t.Fatalf("usuario = %+v", got)
			}
			if stored, _ := repo.Stored(tc.in.ID); !stored.UltimoAcceso.Equal(hoy) {
				t.Fatalf("ultimoAcceso guardado = %v", stored.UltimoAcceso)
			}
		})
	}
}

// Login dos veces: una sola alta y ultimoAcceso avanza con cada login.
func TestLogin_DosVeces(t *testing.T) {
	repo := mocks.NewUserRepository()
	uc := newUsers(repo)
	ctx := context.Background()
	if _, err := uc.Login(ctx, domain.User{ID: "nuevo"}); err != nil {
		t.Fatalf("primer login: %v", err)
	}
	despues := hoy.Add(time.Hour)
	uc.Now = func() time.Time { return despues }
	got, err := uc.Login(ctx, domain.User{ID: "nuevo"})
	if err != nil {
		t.Fatalf("segundo login: %v", err)
	}
	if repo.Creates != 1 || !got.UltimoAcceso.Equal(despues) || !got.CreadoEn.Equal(hoy) {
		t.Fatalf("creates = %d, usuario = %+v", repo.Creates, got)
	}
}

// Login de un usuario existente: si falla la actualización de ultimoAcceso, se propaga.
func TestLogin_FallaUltimoAcceso(t *testing.T) {
	repo := mocks.NewUserRepository(existente)
	repo.UpdateErr = errBoom
	if _, err := newUsers(repo).Login(context.Background(), domain.User{ID: "u1"}); !errors.Is(err, errBoom) {
		t.Fatalf("err = %v, want %v", err, errBoom)
	}
}
