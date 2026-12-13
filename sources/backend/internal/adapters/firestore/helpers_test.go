package firestore_test

import (
	"context"
	"fmt"
	"os"
	"strings"
	"testing"
	"time"

	fsdk "cloud.google.com/go/firestore"

	adapter "github.com/gapsi-test/backend/internal/adapters/firestore"
)

// newTestClient conecta al emulador; sin FIRESTORE_EMULATOR_HOST el test se salta.
func newTestClient(t *testing.T) *fsdk.Client {
	t.Helper()
	if os.Getenv("FIRESTORE_EMULATOR_HOST") == "" {
		t.Skip("FIRESTORE_EMULATOR_HOST no definido: se omite la integración con Firestore")
	}
	project := os.Getenv("GCP_PROJECT_ID")
	if project == "" {
		project = "demo-gapsi"
	}
	client, err := adapter.NewClient(context.Background(), project)
	if err != nil {
		t.Fatalf("NewClient: %v", err)
	}
	t.Cleanup(func() { _ = client.Close() })
	return client
}

// uniqueUserID evita choques con el seed de Tank y entre tests.
func uniqueUserID(t *testing.T) string {
	name := strings.NewReplacer("/", "-", " ", "_").Replace(t.Name())
	return fmt.Sprintf("test-%s-%d", name, time.Now().UnixNano())
}
