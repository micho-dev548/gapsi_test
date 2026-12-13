// Package http es el adaptador de entrada: expone la API REST con Gin.
package http

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

// NewRouter arma las rutas del servicio. /health no exige identidad; /login, /register y
// /tasks sí (X-User-*). /tasks además da de alta al usuario si no existe (E01-REQ-09).
func NewRouter(tasks TaskService, users UserService) *gin.Engine {
	r := gin.New()
	r.Use(gin.Logger(), gin.Recovery())

	r.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	})

	u := &userHandler{svc: users}
	r.POST("/login", requireUser, u.login)
	r.POST("/register", requireUser, u.register)

	h := &taskHandler{svc: tasks}
	g := r.Group("/tasks", requireUser, u.ensure)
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
