package firestore

import (
	"context"
	"fmt"
	"time"

	fsdk "cloud.google.com/go/firestore"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"

	"github.com/gapsi-test/backend/internal/domain"
	"github.com/gapsi-test/backend/internal/ports"
)

// userDoc es la forma del documento users/{sub} (AD-10).
type userDoc struct {
	Nombre       string    `firestore:"nombre"`
	Email        string    `firestore:"email"`
	Foto         string    `firestore:"foto"`
	CreadoEn     time.Time `firestore:"creadoEn"`
	UltimoAcceso time.Time `firestore:"ultimoAcceso"`
}

// PATTERN: Repository — FirestoreUserRepository es el adaptador de ports.UserRepository;
// el alta idempotente (AD-6) se apoya en el Create atómico de Firestore.
type FirestoreUserRepository struct {
	col *fsdk.CollectionRef
}

var _ ports.UserRepository = (*FirestoreUserRepository)(nil)

// NewFirestoreUserRepository crea el repositorio sobre la colección users.
func NewFirestoreUserRepository(client *fsdk.Client) *FirestoreUserRepository {
	return &FirestoreUserRepository{col: client.Collection(usersCollection)}
}

// Create usa id = sub; si ya existe devuelve ErrAlreadyExists y no lo sobrescribe.
func (r *FirestoreUserRepository) Create(ctx context.Context, user domain.User) error {
	if !validDocID(user.ID) {
		return fmt.Errorf("firestore: id de usuario inválido %q", user.ID)
	}
	now := time.Now()
	if user.CreadoEn.IsZero() {
		user.CreadoEn = now
	}
	if user.UltimoAcceso.IsZero() {
		user.UltimoAcceso = user.CreadoEn
	}
	doc := userDoc{
		Nombre:       user.Nombre,
		Email:        user.Email,
		Foto:         user.Foto,
		CreadoEn:     user.CreadoEn.UTC().Truncate(time.Millisecond),
		UltimoAcceso: user.UltimoAcceso.UTC().Truncate(time.Millisecond),
	}
	_, err := r.col.Doc(user.ID).Create(ctx, doc)
	if status.Code(err) == codes.AlreadyExists {
		return domain.ErrAlreadyExists
	}
	if err != nil {
		return fmt.Errorf("firestore: crear usuario: %w", err)
	}
	return nil
}

// Get devuelve el usuario o ErrNotFound.
func (r *FirestoreUserRepository) Get(ctx context.Context, id string) (domain.User, error) {
	if !validDocID(id) {
		return domain.User{}, domain.ErrNotFound
	}
	snap, err := r.col.Doc(id).Get(ctx)
	if isNotFound(err) {
		return domain.User{}, domain.ErrNotFound
	}
	if err != nil {
		return domain.User{}, fmt.Errorf("firestore: leer usuario: %w", err)
	}
	var doc userDoc
	if err := snap.DataTo(&doc); err != nil {
		return domain.User{}, fmt.Errorf("firestore: decodificar usuario: %w", err)
	}
	return domain.User{
		ID:           snap.Ref.ID,
		Nombre:       doc.Nombre,
		Email:        doc.Email,
		Foto:         doc.Foto,
		CreadoEn:     doc.CreadoEn.UTC(),
		UltimoAcceso: doc.UltimoAcceso.UTC(),
	}, nil
}

// UpdateUltimoAcceso solo actualiza; Update falla con NotFound si el usuario no existe.
func (r *FirestoreUserRepository) UpdateUltimoAcceso(ctx context.Context, id string, at time.Time) error {
	if !validDocID(id) {
		return domain.ErrNotFound
	}
	_, err := r.col.Doc(id).Update(ctx, []fsdk.Update{
		{Path: "ultimoAcceso", Value: at.UTC().Truncate(time.Millisecond)},
	})
	if isNotFound(err) {
		return domain.ErrNotFound
	}
	if err != nil {
		return fmt.Errorf("firestore: actualizar ultimoAcceso: %w", err)
	}
	return nil
}
