package http

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
)

func TestRouter(t *testing.T) {
	gin.SetMode(gin.TestMode)
	r := NewRouter()

	tests := []struct {
		name   string
		method string
		path   string
		want   int
	}{
		{"health responde ok", http.MethodGet, "/health", http.StatusOK},
		{"ruta inexistente da 404", http.MethodGet, "/no-existe", http.StatusNotFound},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			w := httptest.NewRecorder()
			r.ServeHTTP(w, httptest.NewRequest(tt.method, tt.path, nil))
			if w.Code != tt.want {
				t.Errorf("status = %d, want %d", w.Code, tt.want)
			}
		})
	}
}
