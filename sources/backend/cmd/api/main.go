package main

import (
	"log"
	"os"

	"github.com/joho/godotenv"

	httpadapter "github.com/gapsi-test/backend/internal/adapters/http"
)

func main() {
	// En local carga .env; en Cloud Run las variables vienen del entorno.
	_ = godotenv.Load()

	port := os.Getenv("PORT")
	if port == "" {
		port = "8081"
	}

	log.Printf("backend escuchando en :%s", port)
	if err := httpadapter.NewRouter().Run(":" + port); err != nil {
		log.Fatal(err)
	}
}
