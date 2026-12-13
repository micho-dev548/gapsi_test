package http

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"

	"github.com/gapsi-test/backend/internal/app"
	"github.com/gapsi-test/backend/internal/domain"
	"github.com/gapsi-test/backend/internal/ports/mocks"
)

// newAccessRouter arma el router con un usuario ya registrado (u1) y tareas vacías.
func newAccessRouter(t *testing.T) (*gin.Engine, *mocks.UserRepository) {
	t.Helper()
	gin.SetMode(gin.TestMode)
	users := mocks.NewUserRepository(domain.User{ID: "u1", Nombre: "Ana", Email: "ana@example.com", CreadoEn: base, UltimoAcceso: base})
	return NewRouter(app.NewTaskUseCases(mocks.NewTaskRepository()), app.NewUserUseCases(users)), users
}

// doAs hace la petición con los headers internos X-User-* que pone el gateway.
func doAs(r http.Handler, method, path string, headers map[string]string) *httptest.ResponseRecorder {
	req := httptest.NewRequest(method, path, nil)
	for k, v := range headers {
		req.Header.Set(k, v)
	}
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	return w
}

func identity(id string) map[string]string {
	return map[string]string{
		HeaderUserID:      id,
		HeaderUserEmail:   "beto@example.com",
		HeaderUserName:    "Jos%C3%A9%20P%C3%A9rez", // "José Pérez" percent-encoded
		HeaderUserPicture: "https%3A%2F%2Flh3.googleusercontent.com%2Fa%2Fx%3Fs%3D96",
	}
}

type userBody struct {
	ID           string `json:"id"`
	Nombre       string `json:"nombre"`
	Email        string `json:"email"`
	Foto         string `json:"foto"`
	CreadoEn     string `json:"creadoEn"`
	UltimoAcceso string `json:"ultimoAcceso"`
}

// E01-REQ-06/07/08: status y código de cada caso de acceso.
func TestRouter_Access(t *testing.T) {
	cases := []struct {
		name     string
		method   string
		path     string
		userID   string
		wantCode int
		wantErr  string
	}{
		{"register usuario nuevo", http.MethodPost, "/register", "nuevo", 201, ""},
		{"register usuario existente", http.MethodPost, "/register", "u1", 409, "ALREADY_REGISTERED"},
		{"register sin identidad", http.MethodPost, "/register", "", 401, "UNAUTHORIZED"},
		{"login usuario nuevo", http.MethodPost, "/login", "nuevo", 200, ""},
		{"login usuario existente", http.MethodPost, "/login", "u1", 200, ""},
		{"login sin identidad", http.MethodPost, "/login", "", 401, "UNAUTHORIZED"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			r, _ := newAccessRouter(t)
			h := identity(tc.userID)
			if tc.userID == "" {
				delete(h, HeaderUserID)
			}
			w := doAs(r, tc.method, tc.path, h)
			if w.Code != tc.wantCode {
				t.Fatalf("status = %d, want %d (body %s)", w.Code, tc.wantCode, w.Body)
			}
			if tc.wantErr == "" {
				return
			}
			var eb errorBody
			_ = json.Unmarshal(w.Body.Bytes(), &eb)
			if eb.Error.Code != tc.wantErr || eb.Error.Message == "" {
				t.Fatalf("error = %+v, want %s", eb.Error, tc.wantErr)
			}
		})
	}
}

// POST /register dos veces: 201 con el usuario (nombre y foto decodificados) y luego 409.
func TestRouter_RegisterDosVeces(t *testing.T) {
	r, users := newAccessRouter(t)
	w := doAs(r, http.MethodPost, "/register", identity("nuevo"))
	if w.Code != 201 {
		t.Fatalf("status = %d body = %s", w.Code, w.Body)
	}
	var got userBody
	_ = json.Unmarshal(w.Body.Bytes(), &got)
	if got.ID != "nuevo" || got.Nombre != "José Pérez" || got.Foto != "https://lh3.googleusercontent.com/a/x?s=96" ||
		got.Email != "beto@example.com" || !isoMillisUTC.MatchString(got.CreadoEn) || got.UltimoAcceso != got.CreadoEn {
		t.Fatalf("usuario = %+v", got)
	}
	if stored, ok := users.Stored("nuevo"); !ok || stored.Nombre != "José Pérez" {
		t.Fatalf("guardado = %+v", stored)
	}
	if w := doAs(r, http.MethodPost, "/register", identity("nuevo")); w.Code != 409 || !strings.Contains(w.Body.String(), `"ALREADY_REGISTERED"`) {
		t.Fatalf("segundo register = %d %s", w.Code, w.Body)
	}
}

// POST /login dos veces: 200 ambas, una sola alta y ultimoAcceso actualizado.
func TestRouter_LoginDosVeces(t *testing.T) {
	r, users := newAccessRouter(t)
	for i := range 2 {
		w := doAs(r, http.MethodPost, "/login", identity("u1"))
		if w.Code != 200 {
			t.Fatalf("login %d: status = %d body = %s", i, w.Code, w.Body)
		}
		var got userBody
		_ = json.Unmarshal(w.Body.Bytes(), &got)
		if got.ID != "u1" || got.Nombre != "Ana" || got.CreadoEn != "2026-12-12T10:00:00.123Z" || got.UltimoAcceso <= got.CreadoEn {
			t.Fatalf("login %d: usuario = %+v", i, got)
		}
	}
	if users.Creates != 0 {
		t.Fatalf("creates = %d, want 0", users.Creates)
	}
	if stored, _ := users.Stored("u1"); !stored.UltimoAcceso.After(base) {
		t.Fatalf("ultimoAcceso guardado = %v", stored.UltimoAcceso)
	}
}

// E01-REQ-09: GET /tasks de un usuario nuevo lo registra antes de atender; repetir no duplica.
func TestRouter_TasksAltaAutomatica(t *testing.T) {
	r, users := newAccessRouter(t)
	for range 2 {
		w := doAs(r, http.MethodGet, "/tasks", identity("nuevo"))
		if w.Code != 200 || w.Body.String() != `{"items":[],"nextCursor":null}` {
			t.Fatalf("status = %d body = %s", w.Code, w.Body)
		}
	}
	stored, ok := users.Stored("nuevo")
	if !ok || users.Creates != 1 || stored.Nombre != "José Pérez" || stored.Email != "beto@example.com" {
		t.Fatalf("creates = %d, guardado = %+v", users.Creates, stored)
	}
}

// Si el alta automática falla, /tasks responde 500 sin detalle interno.
func TestRouter_TasksAltaAutomaticaFalla(t *testing.T) {
	r, users := newAccessRouter(t)
	users.Err = errBoomHTTP
	w := doAs(r, http.MethodGet, "/tasks", identity("nuevo"))
	if w.Code != 500 || strings.Contains(w.Body.String(), "detalle") {
		t.Fatalf("status = %d body = %s", w.Code, w.Body)
	}
}

// Header mal codificado: se usa el valor tal cual en lugar de fallar.
func TestDecodeHeader(t *testing.T) {
	cases := []struct{ in, want string }{
		{"Jos%C3%A9", "José"},
		{"sin%20codificar%", "sin%20codificar%"},
		{"", ""},
		{"a+b", "a+b"},
	}
	for _, tc := range cases {
		if got := decodeHeader(tc.in); got != tc.want {
			t.Errorf("decodeHeader(%q) = %q, want %q", tc.in, got, tc.want)
		}
	}
}

// Si falla el repositorio, /login y /register responden 500 sin detalle interno.
func TestRouter_AccessInternalError(t *testing.T) {
	for _, path := range []string{"/login", "/register"} {
		t.Run(path, func(t *testing.T) {
			r, users := newAccessRouter(t)
			users.Err = errBoomHTTP
			w := doAs(r, http.MethodPost, path, identity("nuevo"))
			if w.Code != 500 || !strings.Contains(w.Body.String(), `"INTERNAL_ERROR"`) || strings.Contains(w.Body.String(), "detalle") {
				t.Fatalf("status = %d body = %s", w.Code, w.Body)
			}
		})
	}
}
