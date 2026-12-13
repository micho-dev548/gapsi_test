package http

import (
	"context"
	"net/http"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"

	"github.com/gapsi-test/backend/internal/app"
	"github.com/gapsi-test/backend/internal/domain"
)

// HeaderUserID trae el sub de Google; solo lo pone el gateway (AD-2, INV-4).
const HeaderUserID = "X-User-Id"

const ctxUserID = "userID"

// TaskService son los casos de uso que necesitan los handlers (los implementa app.TaskUseCases).
type TaskService interface {
	ListTasks(ctx context.Context, userID, cursor string, limit int) (domain.Page[domain.Task], error)
	CreateTask(ctx context.Context, userID, titulo, descripcion string) (domain.Task, error)
	ToggleTask(ctx context.Context, userID, id string, completada bool) (domain.Task, error)
	DeleteTask(ctx context.Context, userID, id string) error
}

var _ TaskService = (*app.TaskUseCases)(nil)

// taskJSON es la tarea en la API: sin userId ni eliminada; creadoEn en ISO 8601 UTC con milisegundos.
type taskJSON struct {
	ID          string `json:"id"`
	Titulo      string `json:"titulo"`
	Descripcion string `json:"descripcion"`
	Completada  bool   `json:"completada"`
	CreadoEn    string `json:"creadoEn"`
}

type pageJSON struct {
	Items      []taskJSON `json:"items"`
	NextCursor *string    `json:"nextCursor"`
}

const isoMillis = "2006-01-02T15:04:05.000Z"

func toJSON(t domain.Task) taskJSON {
	return taskJSON{
		ID:          t.ID,
		Titulo:      t.Titulo,
		Descripcion: t.Descripcion,
		Completada:  t.Completada,
		CreadoEn:    t.CreadoEn.UTC().Format(isoMillis),
	}
}

// createTaskRequest: cualquier otro campo (id, userId, completada...) se ignora (INV-10).
type createTaskRequest struct {
	Titulo      string `json:"titulo"`
	Descripcion string `json:"descripcion"`
}

// toggleTaskRequest: completada es obligatoria, por eso es puntero.
type toggleTaskRequest struct {
	Completada *bool `json:"completada"`
}

// requireUserID corta con 401 si el gateway no envió la identidad.
func requireUserID(c *gin.Context) {
	userID := strings.TrimSpace(c.GetHeader(HeaderUserID))
	if userID == "" {
		writeError(c, http.StatusUnauthorized, codeUnauthorized, "Falta la identidad del usuario")
		return
	}
	c.Set(ctxUserID, userID)
	c.Next()
}

type taskHandler struct {
	svc TaskService
}

// GET /tasks?cursor=&limit=
func (h *taskHandler) list(c *gin.Context) {
	limit := app.DefaultLimit
	if raw, ok := c.GetQuery("limit"); ok {
		n, err := strconv.Atoi(raw)
		if err != nil {
			writeError(c, http.StatusBadRequest, codeValidation, "limit debe ser un número entre 1 y 50")
			return
		}
		limit = n
	}
	page, err := h.svc.ListTasks(c.Request.Context(), c.GetString(ctxUserID), c.Query("cursor"), limit)
	if err != nil {
		writeDomainError(c, err)
		return
	}
	out := pageJSON{Items: make([]taskJSON, 0, len(page.Items)), NextCursor: page.NextCursor}
	for _, t := range page.Items {
		out.Items = append(out.Items, toJSON(t))
	}
	c.JSON(http.StatusOK, out)
}

// POST /tasks
func (h *taskHandler) create(c *gin.Context) {
	var req createTaskRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		writeError(c, http.StatusBadRequest, codeValidation, "El cuerpo debe ser JSON con titulo y descripcion de tipo texto")
		return
	}
	task, err := h.svc.CreateTask(c.Request.Context(), c.GetString(ctxUserID), req.Titulo, req.Descripcion)
	if err != nil {
		writeDomainError(c, err)
		return
	}
	c.Header("Location", "/tasks/"+task.ID)
	c.JSON(http.StatusCreated, toJSON(task))
}

// PATCH /tasks/{id} con { "completada": bool }
func (h *taskHandler) toggle(c *gin.Context) {
	var req toggleTaskRequest
	if err := c.ShouldBindJSON(&req); err != nil || req.Completada == nil {
		writeError(c, http.StatusBadRequest, codeValidation, "El cuerpo debe ser JSON con completada booleana")
		return
	}
	task, err := h.svc.ToggleTask(c.Request.Context(), c.GetString(ctxUserID), c.Param("id"), *req.Completada)
	if err != nil {
		writeDomainError(c, err)
		return
	}
	c.JSON(http.StatusOK, toJSON(task))
}

// DELETE /tasks/{id}: borrado lógico, 204 sin cuerpo.
func (h *taskHandler) delete(c *gin.Context) {
	if err := h.svc.DeleteTask(c.Request.Context(), c.GetString(ctxUserID), c.Param("id")); err != nil {
		writeDomainError(c, err)
		return
	}
	c.Status(http.StatusNoContent)
}
