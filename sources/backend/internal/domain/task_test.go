package domain_test

import (
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/gapsi-test/backend/internal/domain"
)

// E02-REQ-04/05: la Factory valida y arma la tarea con sus valores por defecto.
func TestNewTask(t *testing.T) {
	cases := []struct {
		name            string
		userID          string
		titulo          string
		descripcion     string
		wantErr         bool
		wantTitulo      string
		wantDescripcion string
	}{
		{"válida", "u1", "Comprar pan", "Integral", false, "Comprar pan", "Integral"},
		{"recorta el título", "u1", "  Comprar pan  ", "", false, "Comprar pan", ""},
		{"recorta la descripción", "u1", "Pan", "  Integral \n", false, "Pan", "Integral"},
		{"título de 1", "u1", "a", "", false, "a", ""},
		{"título de 100", "u1", strings.Repeat("a", 100), "", false, strings.Repeat("a", 100), ""},
		{"título de 100 runas multibyte", "u1", strings.Repeat("ñ", 100), "", false, strings.Repeat("ñ", 100), ""},
		{"descripción de 500", "u1", "Pan", strings.Repeat("d", 500), false, "Pan", strings.Repeat("d", 500)},
		{"título vacío", "u1", "", "", true, "", ""},
		{"título solo espacios", "u1", "   ", "", true, "", ""},
		{"título de 101", "u1", strings.Repeat("a", 101), "", true, "", ""},
		{"descripción de 501", "u1", "Pan", strings.Repeat("d", 501), true, "", ""},
		{"sin usuario", "", "Pan", "", true, "", ""},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			before := time.Now().UTC().Add(-time.Millisecond)
			got, err := domain.NewTask(tc.userID, tc.titulo, tc.descripcion)
			if tc.wantErr {
				if !errors.Is(err, domain.ErrValidation) {
					t.Fatalf("err = %v, want ErrValidation", err)
				}
				return
			}
			if err != nil {
				t.Fatalf("err = %v", err)
			}
			if got.Titulo != tc.wantTitulo || got.Descripcion != tc.wantDescripcion {
				t.Errorf("titulo/descripcion = %q/%q, want %q/%q", got.Titulo, got.Descripcion, tc.wantTitulo, tc.wantDescripcion)
			}
			if got.ID != "" || got.Completada || got.Eliminada || got.UserID != tc.userID {
				t.Errorf("valores por defecto incorrectos: %+v", got)
			}
			if got.CreadoEn.Location() != time.UTC || got.CreadoEn.Before(before) || got.CreadoEn.Nanosecond()%int(time.Millisecond) != 0 {
				t.Errorf("CreadoEn = %v: debe ser ahora, UTC y en milisegundos", got.CreadoEn)
			}
		})
	}
}

func TestValidationError(t *testing.T) {
	err := domain.NewValidationError("el título es obligatorio")
	if !errors.Is(err, domain.ErrValidation) {
		t.Fatal("ValidationError debe ser ErrValidation")
	}
	if err.Error() != "el título es obligatorio" {
		t.Errorf("mensaje = %q", err.Error())
	}
}
