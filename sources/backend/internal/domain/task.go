// Package domain contiene las entidades y errores del negocio; no conoce Gin ni Firestore.
package domain

import (
	"strings"
	"time"
	"unicode/utf8"
)

// Límites de los campos de una tarea (E02-REQ-05).
const (
	MaxTituloLen      = 100
	MaxDescripcionLen = 500
)

// Task es una tarea de un usuario. CreadoEn es la única fuente de fecha y hora.
type Task struct {
	ID          string
	Titulo      string
	Descripcion string
	Completada  bool
	Eliminada   bool   // borrado lógico (INV-7); no se expone en la API
	UserID      string // sub de Google del dueño; no se expone en la API
	CreadoEn    time.Time
}

// PATTERN: Factory — NewTask es el único punto donde nace una tarea: valida titulo y
// descripcion y fija los valores por defecto (sin id, no completada, no eliminada, creadoEn ahora).
func NewTask(userID, titulo, descripcion string) (Task, error) {
	if strings.TrimSpace(userID) == "" {
		return Task{}, NewValidationError("la tarea necesita un usuario")
	}
	titulo = strings.TrimSpace(titulo)
	descripcion = strings.TrimSpace(descripcion)

	// Se cuentan caracteres (runas), no bytes.
	if n := utf8.RuneCountInString(titulo); n < 1 || n > MaxTituloLen {
		return Task{}, NewValidationError("el título debe tener entre 1 y 100 caracteres")
	}
	if utf8.RuneCountInString(descripcion) > MaxDescripcionLen {
		return Task{}, NewValidationError("la descripción no puede superar 500 caracteres")
	}

	return Task{
		Titulo:      titulo,
		Descripcion: descripcion,
		UserID:      userID,
		// El id lo asigna el repositorio (INV-5); la API entrega creadoEn con milisegundos.
		CreadoEn: time.Now().UTC().Truncate(time.Millisecond),
	}, nil
}
