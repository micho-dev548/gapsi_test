package domain

import "errors"

// Errores de dominio; el adaptador HTTP los traduce a códigos (AD-3).
var (
	ErrNotFound      = errors.New("recurso no encontrado")
	ErrAlreadyExists = errors.New("el recurso ya existe")
	ErrInvalidCursor = errors.New("cursor inválido")
)
