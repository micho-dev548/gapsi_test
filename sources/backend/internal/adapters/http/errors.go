package http

import (
	"errors"
	"log"
	"net/http"

	"github.com/gin-gonic/gin"

	"github.com/gapsi-test/backend/internal/domain"
)

// Códigos de error de las convenciones (AD-3).
const (
	codeValidation    = "VALIDATION_ERROR"
	codeInvalidCursor = "INVALID_CURSOR"
	codeUnauthorized  = "UNAUTHORIZED"
	codeForbidden     = "FORBIDDEN"
	codeNotFound      = "NOT_FOUND"
	codeAlreadyExists = "ALREADY_REGISTERED"
	codeTaskDeleted   = "TASK_DELETED"
	codeInternal      = "INTERNAL_ERROR"
)

type errorDetail struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

// errorResponse es la forma única del error: { "error": { "code", "message" } }.
type errorResponse struct {
	Error errorDetail `json:"error"`
}

func writeError(c *gin.Context, status int, code, message string) {
	c.AbortWithStatusJSON(status, errorResponse{Error: errorDetail{Code: code, Message: message}})
}

// writeDomainError traduce un error de dominio a HTTP; lo desconocido es 500 sin detalles internos.
func writeDomainError(c *gin.Context, err error) {
	var verr *domain.ValidationError
	switch {
	case errors.As(err, &verr):
		writeError(c, http.StatusBadRequest, codeValidation, verr.Message)
	case errors.Is(err, domain.ErrValidation):
		writeError(c, http.StatusBadRequest, codeValidation, "Datos inválidos")
	case errors.Is(err, domain.ErrInvalidCursor):
		writeError(c, http.StatusBadRequest, codeInvalidCursor, "El cursor no es válido")
	case errors.Is(err, domain.ErrNotFound):
		writeError(c, http.StatusNotFound, codeNotFound, "La tarea no existe")
	case errors.Is(err, domain.ErrAlreadyExists):
		writeError(c, http.StatusConflict, codeAlreadyExists, "El usuario ya está registrado")
	case errors.Is(err, domain.ErrForbidden):
		writeError(c, http.StatusForbidden, codeForbidden, "No tienes permiso sobre esta tarea")
	case errors.Is(err, domain.ErrTaskDeleted):
		writeError(c, http.StatusGone, codeTaskDeleted, "La tarea ha sido eliminada")
	default:
		log.Printf("error interno en %s %s: %v", c.Request.Method, c.FullPath(), err)
		writeError(c, http.StatusInternalServerError, codeInternal, "Error interno del servidor")
	}
}
