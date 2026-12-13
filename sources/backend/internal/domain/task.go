// Package domain contiene las entidades y errores del negocio; no conoce Gin ni Firestore.
package domain

import "time"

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
