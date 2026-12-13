package http

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"regexp"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"

	"github.com/gapsi-test/backend/internal/app"
	"github.com/gapsi-test/backend/internal/domain"
	"github.com/gapsi-test/backend/internal/ports/mocks"
)

var base = time.Date(2026, 12, 12, 10, 0, 0, 123_000_000, time.UTC)

// newTestRouter arma el router con casos de uso reales sobre el repositorio en memoria.
// u1: t01..t12 vivas y del1 eliminada; u2: other.
func newTestRouter(t *testing.T) (*gin.Engine, *mocks.TaskRepository) {
	t.Helper()
	gin.SetMode(gin.TestMode)
	var seed []domain.Task
	for i := 1; i <= 12; i++ {
		seed = append(seed, domain.Task{ID: fmt.Sprintf("t%02d", i), Titulo: fmt.Sprintf("Tarea %d", i), UserID: "u1", CreadoEn: base.Add(time.Duration(i) * time.Minute)})
	}
	seed = append(seed,
		domain.Task{ID: "del1", Titulo: "borrada", UserID: "u1", Eliminada: true, CreadoEn: base},
		domain.Task{ID: "other", Titulo: "ajena", UserID: "u2", CreadoEn: base},
	)
	repo := mocks.NewTaskRepository(seed...)
	return NewRouter(app.NewTaskUseCases(repo), app.NewUserUseCases(mocks.NewUserRepository())), repo
}

var errBoomHTTP = errors.New("firestore caído: detalle interno")

func do(r http.Handler, method, path, userID, body string) *httptest.ResponseRecorder {
	var rd io.Reader
	if body != "" {
		rd = strings.NewReader(body)
	}
	req := httptest.NewRequest(method, path, rd)
	if body != "" {
		req.Header.Set("Content-Type", "application/json")
	}
	if userID != "" {
		req.Header.Set(HeaderUserID, userID)
	}
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	return w
}

type errorBody struct {
	Error struct {
		Code    string `json:"code"`
		Message string `json:"message"`
	} `json:"error"`
}

func TestRouter_Health(t *testing.T) {
	r, _ := newTestRouter(t)
	cases := []struct {
		name   string
		method string
		path   string
		want   int
	}{
		{"health responde ok sin identidad", http.MethodGet, "/health", http.StatusOK},
		{"ruta inexistente da 404", http.MethodGet, "/no-existe", http.StatusNotFound},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if w := do(r, tc.method, tc.path, "", ""); w.Code != tc.want {
				t.Errorf("status = %d, want %d", w.Code, tc.want)
			}
		})
	}
}

// Tabla de verificación de la historia: status y código de error de cada caso.
func TestRouter_Errors(t *testing.T) {
	cases := []struct {
		name     string
		method   string
		path     string
		userID   string
		body     string
		wantCode int
		wantErr  string // code de AD-3; vacío si no es error
		wantMsg  string // mensaje exacto si importa
	}{
		{"sin X-User-Id en GET", http.MethodGet, "/tasks", "", "", 401, "UNAUTHORIZED", ""},
		{"sin X-User-Id en POST", http.MethodPost, "/tasks", "", `{"titulo":"x"}`, 401, "UNAUTHORIZED", ""},
		{"X-User-Id en blanco", http.MethodDelete, "/tasks/t01", "   ", "", 401, "UNAUTHORIZED", ""},
		{"limit=0", http.MethodGet, "/tasks?limit=0", "u1", "", 400, "VALIDATION_ERROR", ""},
		{"limit=51", http.MethodGet, "/tasks?limit=51", "u1", "", 400, "VALIDATION_ERROR", ""},
		{"limit no numérico", http.MethodGet, "/tasks?limit=abc", "u1", "", 400, "VALIDATION_ERROR", ""},
		{"cursor ilegible", http.MethodGet, "/tasks?cursor=zzz", "u1", "", 400, "INVALID_CURSOR", ""},
		{"titulo solo espacios", http.MethodPost, "/tasks", "u1", `{"titulo":"   "}`, 400, "VALIDATION_ERROR", ""},
		{"titulo de 101", http.MethodPost, "/tasks", "u1", `{"titulo":"` + strings.Repeat("a", 101) + `"}`, 400, "VALIDATION_ERROR", ""},
		{"descripcion de 501", http.MethodPost, "/tasks", "u1", `{"titulo":"a","descripcion":"` + strings.Repeat("d", 501) + `"}`, 400, "VALIDATION_ERROR", ""},
		{"body no JSON", http.MethodPost, "/tasks", "u1", `{titulo`, 400, "VALIDATION_ERROR", ""},
		{"titulo con tipo incorrecto", http.MethodPost, "/tasks", "u1", `{"titulo":5}`, 400, "VALIDATION_ERROR", ""},
		{"PATCH sin completada", http.MethodPatch, "/tasks/t01", "u1", `{}`, 400, "VALIDATION_ERROR", ""},
		{"PATCH completada no booleana", http.MethodPatch, "/tasks/t01", "u1", `{"completada":"si"}`, 400, "VALIDATION_ERROR", ""},
		{"PATCH inexistente", http.MethodPatch, "/tasks/nope", "u1", `{"completada":true}`, 404, "NOT_FOUND", ""},
		{"PATCH ajena", http.MethodPatch, "/tasks/other", "u1", `{"completada":true}`, 403, "FORBIDDEN", ""},
		{"PATCH propia eliminada", http.MethodPatch, "/tasks/del1", "u1", `{"completada":true}`, 410, "TASK_DELETED", "La tarea ha sido eliminada"},
		{"DELETE inexistente", http.MethodDelete, "/tasks/nope", "u1", "", 404, "NOT_FOUND", ""},
		{"DELETE ajena", http.MethodDelete, "/tasks/other", "u1", "", 403, "FORBIDDEN", ""},
		{"DELETE propia eliminada", http.MethodDelete, "/tasks/del1", "u1", "", 410, "TASK_DELETED", "La tarea ha sido eliminada"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			r, _ := newTestRouter(t)
			w := do(r, tc.method, tc.path, tc.userID, tc.body)
			if w.Code != tc.wantCode {
				t.Fatalf("status = %d, want %d (body %s)", w.Code, tc.wantCode, w.Body)
			}
			var eb errorBody
			if err := json.Unmarshal(w.Body.Bytes(), &eb); err != nil {
				t.Fatalf("body no es JSON: %s", w.Body)
			}
			if eb.Error.Code != tc.wantErr || eb.Error.Message == "" {
				t.Fatalf("error = %+v, want code %s con mensaje", eb.Error, tc.wantErr)
			}
			if tc.wantMsg != "" && eb.Error.Message != tc.wantMsg {
				t.Fatalf("message = %q, want %q", eb.Error.Message, tc.wantMsg)
			}
		})
	}
}

func TestRouter_InternalError(t *testing.T) {
	r, repo := newTestRouter(t)
	repo.Err = errors.New("firestore caído: detalle interno")
	w := do(r, http.MethodGet, "/tasks", "u1", "")
	if w.Code != 500 || !strings.Contains(w.Body.String(), `"INTERNAL_ERROR"`) || strings.Contains(w.Body.String(), "detalle interno") {
		t.Fatalf("status = %d body = %s: debe ser 500 sin filtrar el detalle", w.Code, w.Body)
	}
}

var isoMillisUTC = regexp.MustCompile(`^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$`)

// E02-REQ-01: listado paginado con default 10 y cursor.
func TestRouter_ListTasks(t *testing.T) {
	r, _ := newTestRouter(t)
	w := do(r, http.MethodGet, "/tasks", "u1", "")
	if w.Code != 200 {
		t.Fatalf("status = %d body = %s", w.Code, w.Body)
	}
	var raw map[string]json.RawMessage
	_ = json.Unmarshal(w.Body.Bytes(), &raw)
	var items []map[string]any
	_ = json.Unmarshal(raw["items"], &items)
	var next *string
	_ = json.Unmarshal(raw["nextCursor"], &next)
	if len(items) != 10 || next == nil {
		t.Fatalf("items = %d, nextCursor = %v", len(items), next)
	}
	first := items[0]
	if first["id"] != "t12" || first["creadoEn"] != "2026-12-12T10:12:00.123Z" || !isoMillisUTC.MatchString(first["creadoEn"].(string)) {
		t.Fatalf("primer item = %v", first)
	}
	for _, k := range []string{"userId", "eliminada", "UserID"} {
		if _, ok := first[k]; ok {
			t.Fatalf("el JSON expone %q: %v", k, first)
		}
	}
	for _, k := range []string{"id", "titulo", "descripcion", "completada", "creadoEn"} {
		if _, ok := first[k]; !ok {
			t.Fatalf("falta %q en %v", k, first)
		}
	}

	// Página 2: 2 tareas, nextCursor null y sin la eliminada ni la ajena.
	w = do(r, http.MethodGet, "/tasks?limit=10&cursor="+*next, "u1", "")
	if w.Code != 200 || !strings.Contains(w.Body.String(), `"nextCursor":null`) {
		t.Fatalf("página 2: %d %s", w.Code, w.Body)
	}
	var p2 struct {
		Items []struct{ ID string } `json:"items"`
	}
	_ = json.Unmarshal(w.Body.Bytes(), &p2)
	if len(p2.Items) != 2 || p2.Items[0].ID != "t02" || p2.Items[1].ID != "t01" {
		t.Fatalf("página 2 = %+v", p2)
	}

	// Usuario sin tareas: items vacío (no null).
	w = do(r, http.MethodGet, "/tasks", "sin-tareas", "")
	if w.Body.String() != `{"items":[],"nextCursor":null}` {
		t.Fatalf("vacío = %s", w.Body)
	}
}

// E02-REQ-04, INV-10: 201, completada false, id del sistema aunque el cliente mande uno.
func TestRouter_CreateTask(t *testing.T) {
	r, repo := newTestRouter(t)
	w := do(r, http.MethodPost, "/tasks", "u1", `{"id":"del-cliente","titulo":"  Comprar pan ","descripcion":"Integral","completada":true,"userId":"u2"}`)
	if w.Code != 201 {
		t.Fatalf("status = %d body = %s", w.Code, w.Body)
	}
	var got map[string]any
	_ = json.Unmarshal(w.Body.Bytes(), &got)
	id, _ := got["id"].(string)
	if id == "" || id == "del-cliente" || got["titulo"] != "Comprar pan" || got["descripcion"] != "Integral" || got["completada"] != false {
		t.Fatalf("tarea = %v", got)
	}
	if s, _ := got["creadoEn"].(string); !isoMillisUTC.MatchString(s) {
		t.Fatalf("creadoEn = %v", got["creadoEn"])
	}
	stored, ok := repo.Get(id)
	if !ok || stored.UserID != "u1" || stored.Completada {
		t.Fatalf("guardada = %+v", stored)
	}

	// descripcion es opcional.
	if w := do(r, http.MethodPost, "/tasks", "u1", `{"titulo":"Solo título"}`); w.Code != 201 {
		t.Fatalf("sin descripción: %d %s", w.Code, w.Body)
	}
}

// E02-REQ-06: PATCH true y luego false.
func TestRouter_ToggleTask(t *testing.T) {
	r, repo := newTestRouter(t)
	for _, want := range []bool{true, false} {
		w := do(r, http.MethodPatch, "/tasks/t01", "u1", fmt.Sprintf(`{"completada":%v}`, want))
		if w.Code != 200 {
			t.Fatalf("status = %d body = %s", w.Code, w.Body)
		}
		var got map[string]any
		_ = json.Unmarshal(w.Body.Bytes(), &got)
		if got["completada"] != want || got["id"] != "t01" {
			t.Fatalf("respuesta = %v, want completada %v", got, want)
		}
		if stored, _ := repo.Get("t01"); stored.Completada != want {
			t.Fatalf("guardada = %v", stored.Completada)
		}
	}
}

// E02-REQ-07: 204 sin body y ya no sale en el listado; repetir da 410.
func TestRouter_DeleteTask(t *testing.T) {
	r, repo := newTestRouter(t)
	w := do(r, http.MethodDelete, "/tasks/t12", "u1", "")
	if w.Code != 204 || w.Body.Len() != 0 {
		t.Fatalf("status = %d body = %q", w.Code, w.Body)
	}
	if stored, _ := repo.Get("t12"); !stored.Eliminada {
		t.Fatal("no quedó eliminada")
	}
	if strings.Contains(do(r, http.MethodGet, "/tasks?limit=50", "u1", "").Body.String(), `"t12"`) {
		t.Fatal("sigue en el listado")
	}
	if w := do(r, http.MethodDelete, "/tasks/t12", "u1", ""); w.Code != 410 {
		t.Fatalf("segundo DELETE = %d", w.Code)
	}
}
