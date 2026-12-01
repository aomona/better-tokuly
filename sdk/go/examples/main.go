// Command example shows minimal Tokuly Go SDK usage.
//
// It talks to the Tokuly API at TOKULY_BASE_URL (default
// https://api.tokuly.com) with the bearer token in TOKULY_ACCESS_TOKEN.
// Run it with:
//
//	TOKULY_BASE_URL=https://api.tokuly.com TOKULY_ACCESS_TOKEN=... go run ./examples
package main

import (
	"context"
	"fmt"
	"os"
	"time"

	tokuly "github.com/tokuly/tokuly-go"
)

func main() {
	baseURL := os.Getenv("TOKULY_BASE_URL")
	if baseURL == "" {
		baseURL = "https://api.tokuly.com"
	}
	client, err := tokuly.NewClient(tokuly.Options{
		BaseURL:        baseURL,
		AccessToken:    os.Getenv("TOKULY_ACCESS_TOKEN"),
		ClientPlatform: "go-example",
		Timeout:        10 * time.Second,
	})
	if err != nil {
		fmt.Fprintln(os.Stderr, "new client:", err)
		os.Exit(1)
	}

	ctx := context.Background()

	// Unary RPC through the generated typed service client.
	caps, err := client.AuthService().GetAuthCapabilities(ctx, nil)
	if err != nil {
		fmt.Fprintln(os.Stderr, "getAuthCapabilities:", err)
		os.Exit(1)
	}
	fmt.Printf("capabilities: %v\n", caps["capabilities"])

	// Server-streaming RPC: messages arrive incrementally.
	streamCtx, cancel := context.WithCancel(ctx)
	defer cancel()
	stream, err := client.LocationService().WatchFriendLocations(streamCtx, nil)
	if err != nil {
		fmt.Fprintln(os.Stderr, "watchFriendLocations:", err)
		os.Exit(1)
	}
	defer stream.Close()
	for stream.Next() {
		fmt.Printf("location update: %v\n", stream.Message())
		cancel() // demo: stop after the first update
	}
	if err := stream.Err(); err != nil {
		fmt.Fprintln(os.Stderr, "stream:", err)
		os.Exit(1)
	}
}
