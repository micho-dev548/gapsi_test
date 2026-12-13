package main

import (
	"context"
	"log"
	"os"

	"github.com/joho/godotenv"

	"github.com/gapsi-test/backend/internal/adapters/firestore"
	httpadapter "github.com/gapsi-test/backend/internal/adapters/http"
	"github.com/gapsi-test/backend/internal/app"
)

func main() {
	// En local carga .env; en Cloud Run las variables vienen del entorno.
	_ = godotenv.Load()

	port := os.Getenv("PORT")
	if port == "" {
		port = "8081"
	}

	// Con FIRESTORE_EMULATOR_HOST el SDK usa el emulador local; si no, Firestore de GCP_PROJECT_ID.
	ctx := context.Background()
	client, err := firestore.NewClient(ctx, os.Getenv("GCP_PROJECT_ID"))
	if err != nil {
		log.Fatalf("no se pudo crear el cliente de Firestore: %v", err)
	}
	defer client.Close()

	// Inyección de dependencias: adaptadores Firestore → casos de uso → handlers HTTP.
	tasks := app.NewTaskUseCases(firestore.NewFirestoreTaskRepository(client))
	users := app.NewUserUseCases(firestore.NewFirestoreUserRepository(client))

	log.Printf("backend escuchando en :%s", port)
	if err := httpadapter.NewRouter(tasks, users).Run(":" + port); err != nil {
		log.Fatal(err)
	}
}
