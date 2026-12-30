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

	handler := api.NewHandler()
	// In Docker, the same server also serves the built frontend.
	if staticDir := os.Getenv("STATIC_DIR"); staticDir != "" {
		mux := http.NewServeMux()
		mux.Handle("/api/", handler)
		mux.Handle("/", http.FileServer(http.Dir(staticDir)))
		handler = mux
	}

	server := &http.Server{
		Addr:        address,
		Handler:     handler,
		ReadTimeout: 5 * time.Second, // Do not let slow clients hold connections open.
	}

	log.Printf("listening on http://%s", address)
	log.Fatal(server.ListenAndServe())
}
