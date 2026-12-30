// Command backend starts the calculator API server.
package main

import (
	"log"
	"net/http"
	"os"
	"time"

	"calculator/internal/api"
)

func main() {
	address := os.Getenv("ADDR")
	if address == "" {
		address = "localhost:8080"
	}

	server := &http.Server{
		Addr:        address,
		Handler:     api.NewHandler(),
		ReadTimeout: 5 * time.Second, // Do not let slow clients hold connections open.
	}

	log.Printf("listening on http://%s", address)
	log.Fatal(server.ListenAndServe())
}
