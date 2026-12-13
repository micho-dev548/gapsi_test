// Package http es el adaptador de entrada: expone la API REST con Gin.
package http

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

// NewRouter arma las rutas del servicio. /health no exige identidad; /tasks sí (X-User-Id).
func NewRouter(tasks TaskService) *gin.Engine {
	r := gin.New()
	r.Use(gin.Logger(), gin.Recovery())

	r.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	})

	h := &taskHandler{svc: tasks}
	g := r.Group("/tasks", requireUserID)
	g.GET("", h.list)
	g.POST("", h.create)
	g.PATCH("/:id", h.toggle)
	g.DELETE("/:id", h.delete)

	// Rutas desconocidas también con la forma de error de AD-3.
	r.NoRoute(func(c *gin.Context) {
		writeError(c, http.StatusNotFound, codeNotFound, "Ruta no encontrada")
	})
	return r
}
