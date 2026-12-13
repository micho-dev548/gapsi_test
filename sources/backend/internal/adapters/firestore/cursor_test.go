package firestore

import (
	"errors"
	"testing"

	"github.com/gapsi-test/backend/internal/domain"
)

// Pruebas unitarias del cursor opaco (AD-4); no necesitan el emulador.
func TestCursorRoundTrip(t *testing.T) {
	ids := []string{"abc123", "Xy_-09", "a"}
	for _, id := range ids {
		t.Run(id, func(t *testing.T) {
			got, err := decodeCursor(encodeCursor(id))
			if err != nil {
				t.Fatalf("decodeCursor: %v", err)
			}
			if got != id {
				t.Fatalf("got %q, want %q", got, id)
			}
		})
	}
}

func TestDecodeCursorInvalid(t *testing.T) {
	cases := []struct {
		name   string
		cursor string
	}{
		{"no decodifica", "!!!"},
		{"bytes no UTF-8", "zzz"},
		{"vacío tras decodificar", "="},
		{"contiene barra", encodeCursor("a/b")},
		{"demasiado largo", encodeCursor(string(make([]byte, 2000)))},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if _, err := decodeCursor(tc.cursor); !errors.Is(err, domain.ErrInvalidCursor) {
				t.Fatalf("err = %v, want ErrInvalidCursor", err)
			}
		})
	}
}
