package http

import (
	"context"
	"net/http"
	"net/url"
	"strings"

	"github.com/gin-gonic/gin"

	"github.com/gapsi-test/backend/internal/app"
	"github.com/gapsi-test/backend/internal/domain"
)

// Identidad interna: solo la pone el gateway, que descarta la del cliente (AD-2, INV-4, INV-9).
// Nombre y foto llegan percent-encoded.
const (
	HeaderUserID      = "X-User-Id"
	HeaderUserEmail   = "X-User-Email"
	HeaderUserName    = "X-User-Name"
	HeaderUserPicture = "X-User-Picture"
)

const (
	ctxUserID = "userID"
	ctxUser   = "user"
)

// UserService son los casos de uso de acceso (los implementa app.UserUseCases).
type UserService interface {
	EnsureUser(ctx context.Context, user domain.User) error
	Login(ctx context.Context, user domain.User) (domain.User, error)
	Register(ctx context.Context, user domain.User) (domain.User, error)
}

var _ UserService = (*app.UserUseCases)(nil)

// userJSON es el usuario en la API; fechas en ISO 8601 UTC con milisegundos.
type userJSON struct {
	ID           string `json:"id"`
	Nombre       string `json:"nombre"`
	Email        string `json:"email"`
	Foto         string `json:"foto"`
	CreadoEn     string `json:"creadoEn"`
	UltimoAcceso string `json:"ultimoAcceso"`
}

func toUserJSON(u domain.User) userJSON {
	return userJSON{
		ID:           u.ID,
		Nombre:       u.Nombre,
		Email:        u.Email,
		Foto:         u.Foto,
		CreadoEn:     u.CreadoEn.UTC().Format(isoMillis),
		UltimoAcceso: u.UltimoAcceso.UTC().Format(isoMillis),
	}
}

// decodeHeader quita el percent-encoding; si el valor está mal codificado lo deja tal cual.
func decodeHeader(v string) string {
	if d, err := url.PathUnescape(v); err == nil {
		return d
	}
	return v
}

// requireUser corta con 401 si el gateway no envió la identidad y la deja en el contexto.
func requireUser(c *gin.Context) {
	userID := strings.TrimSpace(c.GetHeader(HeaderUserID))
	if userID == "" {
		writeError(c, http.StatusUnauthorized, codeUnauthorized, "Falta la identidad del usuario")
		return
	}
	c.Set(ctxUserID, userID)
	c.Set(ctxUser, domain.User{
		ID:     userID,
		Email:  strings.TrimSpace(c.GetHeader(HeaderUserEmail)),
		Nombre: decodeHeader(c.GetHeader(HeaderUserName)),
		Foto:   decodeHeader(c.GetHeader(HeaderUserPicture)),
	})
	c.Next()
}

func currentUser(c *gin.Context) domain.User {
	u, _ := c.Get(ctxUser)
	user, _ := u.(domain.User)
	return user
}

type userHandler struct {
	svc UserService
}

// ensure da de alta al usuario antes de atender /tasks (E01-REQ-09, AD-6).
func (h *userHandler) ensure(c *gin.Context) {
	if err := h.svc.EnsureUser(c.Request.Context(), currentUser(c)); err != nil {
		writeDomainError(c, err)
		return
	}
	c.Next()
}

// POST /login: registra si hace falta y actualiza ultimoAcceso; 200 con el usuario.
func (h *userHandler) login(c *gin.Context) {
	user, err := h.svc.Login(c.Request.Context(), currentUser(c))
	if err != nil {
		writeDomainError(c, err)
		return
	}
	c.JSON(http.StatusOK, toUserJSON(user))
}

// POST /register: 201 con el usuario, o 409 ALREADY_REGISTERED si ya existe.
func (h *userHandler) register(c *gin.Context) {
	user, err := h.svc.Register(c.Request.Context(), currentUser(c))
	if err != nil {
		writeDomainError(c, err)
		return
	}
	c.JSON(http.StatusCreated, toUserJSON(user))
}
