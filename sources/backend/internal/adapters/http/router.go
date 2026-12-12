// Package http es el adaptador de entrada: expone la API REST con Gin.
package http

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

// NewRouter arma las rutas del servicio.
func NewRouter() *gin.Engine {
	r := gin.New()
	r.Use(gin.Logger(), gin.Recovery())

	r.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	})

	return r
}
