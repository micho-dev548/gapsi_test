package http

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"

	"github.com/gapsi-test/backend/internal/domain"
)

// Traducción de cada error de dominio a status y código de AD-3.
func TestWriteDomainError(t *testing.T) {
	gin.SetMode(gin.TestMode)
	cases := []struct {
		name     string
		err      error
		wantCode int
		wantErr  string
		wantMsg  string
	}{
		{"validación con mensaje", domain.NewValidationError("titulo vacío"), 400, "VALIDATION_ERROR", "titulo vacío"},
		{"validación genérica", domain.ErrValidation, 400, "VALIDATION_ERROR", "Datos inválidos"},
		{"validación envuelta", fmt.Errorf("capa: %w", domain.ErrValidation), 400, "VALIDATION_ERROR", "Datos inválidos"},
		{"cursor inválido", domain.ErrInvalidCursor, 400, "INVALID_CURSOR", "El cursor no es válido"},
		{"no existe", domain.ErrNotFound, 404, "NOT_FOUND", "La tarea no existe"},
		{"ya registrado", domain.ErrAlreadyExists, 409, "ALREADY_REGISTERED", "El usuario ya está registrado"},
		{"ajena", domain.ErrForbidden, 403, "FORBIDDEN", "No tienes permiso sobre esta tarea"},
		{"eliminada", domain.ErrTaskDeleted, 410, "TASK_DELETED", "La tarea ha sido eliminada"},
		{"desconocido", errors.New("detalle interno"), 500, "INTERNAL_ERROR", "Error interno del servidor"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			w := httptest.NewRecorder()
			c, _ := gin.CreateTestContext(w)
			c.Request = httptest.NewRequest("GET", "/x", nil)
			writeDomainError(c, tc.err)
			var eb errorBody
			_ = json.Unmarshal(w.Body.Bytes(), &eb)
			if w.Code != tc.wantCode || eb.Error.Code != tc.wantErr || eb.Error.Message != tc.wantMsg {
				t.Fatalf("got %d %+v, want %d %s %q", w.Code, eb.Error, tc.wantCode, tc.wantErr, tc.wantMsg)
			}
		})
	}
}
