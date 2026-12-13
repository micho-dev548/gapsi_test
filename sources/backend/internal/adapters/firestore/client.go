// Package firestore es el adaptador de salida: implementa los repositorios con Cloud Firestore.
package firestore

import (
	"context"
	"strings"
	"unicode/utf8"

	fsdk "cloud.google.com/go/firestore"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"
)

// Colecciones del esquema (las define Tank en sources/database).
const (
	tasksCollection = "tasks"
	usersCollection = "users"
)

// NewClient crea el cliente de Firestore para projectID (GCP_PROJECT_ID).
// Con FIRESTORE_EMULATOR_HOST definido el SDK se conecta al emulador local.
func NewClient(ctx context.Context, projectID string) (*fsdk.Client, error) {
	if projectID == "" {
		projectID = fsdk.DetectProjectID
	}
	return fsdk.NewClient(ctx, projectID)
}

// validDocID descarta ids que Firestore rechazaría o que apuntarían a otra ruta.
func validDocID(id string) bool {
	if id == "" || id == "." || id == ".." || len(id) > 1500 || !utf8.ValidString(id) {
		return false
	}
	if strings.Contains(id, "/") {
		return false
	}
	return !(strings.HasPrefix(id, "__") && strings.HasSuffix(id, "__"))
}

// isNotFound indica si el error de Firestore es "documento inexistente".
func isNotFound(err error) bool {
	return status.Code(err) == codes.NotFound
}
