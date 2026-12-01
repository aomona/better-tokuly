//! Minimal Tokuly Rust SDK example.
//!
//! Run against any Connect-compatible Tokuly endpoint:
//!
//! ```sh
//! TOKULY_BASE_URL=http://127.0.0.1:8080 TOKULY_ACCESS_TOKEN=token-123 \
//!   cargo run --example basic
//! ```
//!
//! Without a server the example reports the connection error (which itself
//! demonstrates the SDK's error shape) instead of panicking.

use tokuly::gen::tokuly::identity::v1::GetAuthCapabilitiesRequest;
use tokuly::{ConnectCode, TokulyClient, TokulyError};

#[tokio::main]
async fn main() {
    if let Err(error) = run().await {
        eprintln!("example failed: {error}");
        std::process::exit(1);
    }
}

#[allow(clippy::result_large_err)]
async fn run() -> Result<(), TokulyError> {
    let base_url =
        std::env::var("TOKULY_BASE_URL").unwrap_or_else(|_| "http://127.0.0.1:8080".to_owned());

    let mut builder = TokulyClient::builder(base_url).client_platform("tokuly-rust-example/0.1.0");
    if let Ok(token) = std::env::var("TOKULY_ACCESS_TOKEN") {
        builder = builder.access_token(token);
    }
    let client = builder.build()?;

    // Unary RPC with a generated, typed request and response.
    match client
        .auth_service()
        .get_auth_capabilities(GetAuthCapabilitiesRequest {})
        .await
    {
        Ok(response) => {
            let passkeys = response
                .capabilities
                .map(|caps| caps.passkeys_available)
                .unwrap_or(false);
            println!("auth capabilities: passkeys_available={passkeys}");
        }
        Err(error) if error.code == ConnectCode::Unavailable && error.http_status.is_none() => {
            println!(
                "no server reachable at {} ({})",
                client.base_url(),
                error.message
            );
            println!("point TOKULY_BASE_URL at a Tokuly endpoint to see a live call.");
            return Ok(());
        }
        Err(error) => return Err(error),
    }

    // Server-streaming RPCs return a `ResponseStream` of typed messages.
    // let mut stream = client
    //     .location_service()
    //     .watch_friend_locations(
    //         tokuly::gen::tokuly::geo::v1::WatchFriendLocationsRequest {},
    //     )
    //     .await?;
    // while let Some(message) = futures_util::StreamExt::next(&mut stream).await {
    //     println!("location update: {:?}", message?);
    // }

    Ok(())
}
