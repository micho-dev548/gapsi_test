package domain

import "errors"

// Errores de dominio; el adaptador HTTP los traduce a códigos (AD-3).
var (
	ErrNotFound      = errors.New("recurso no encontrado")
	ErrAlreadyExists = errors.New("el recurso ya existe")
	ErrInvalidCursor = errors.New("cursor inválido")
	ErrForbidden     = errors.New("no tienes permiso sobre esta tarea")
	ErrTaskDeleted   = errors.New("la tarea ha sido eliminada")
	ErrValidation    = errors.New("datos inválidos")
)

// ValidationError lleva el detalle de una entrada inválida y cumple errors.Is(err, ErrValidation).
type ValidationError struct {
	Message string
}

// NewValidationError crea un error de validación con un mensaje para el cliente.
func NewValidationError(message string) error {
	return &ValidationError{Message: message}
}

func (e *ValidationError) Error() string { return e.Message }

// Is permite comparar con ErrValidation sin perder el mensaje.
func (e *ValidationError) Is(target error) bool { return target == ErrValidation }
