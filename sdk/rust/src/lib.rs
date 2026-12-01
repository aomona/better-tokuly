#![allow(clippy::result_large_err)]
//! Typed Rust SDK for the Tokuly API.
//!
//! The SDK speaks the [Connect protocol](https://connectrpc.com) over HTTP:
//! `POST {base_url}/{fully.qualified.Service}/{Method}` with Connect binary
//! protobuf framing by default and Connect JSON as an opt-in transport.
//!
//! ```no_run
//! use tokuly::{TokulyClient, gen::tokuly::identity::v1::GetAuthCapabilitiesRequest};
//!
//! #[tokio::main]
//! async fn main() -> Result<(), tokuly::TokulyError> {
//!     let client = TokulyClient::builder("https://api.tokuly.com")
//!         .access_token("tok_...")
//!         .client_platform("my-app/1.0")
//!         .build()?;
//!
//!     let response = client
//!         .auth_service()
//!         .get_auth_capabilities(GetAuthCapabilitiesRequest {})
//!         .await?;
//!     println!("passkeys: {:?}", response.capabilities);
//!     Ok(())
//! }
//! ```
//!
//! # Coverage
//!
//! Every service/RPC in `sdk/catalog/rpcs.json` has a generated typed client
//! (see [`gen::services`]); server-streaming RPCs return a [`ResponseStream`].
//! Request/response types are generated `prost` message structs in
//! [`gen::tokuly`], produced from the compiler-validated
//! `sdk/ir/descriptors.bin` by `codegen/generate.py`.
//!
//! # Errors
//!
//! Failed RPCs surface as [`TokulyError`], which preserves the HTTP status,
//! the Connect `code`/`message`/`details`, response metadata and the
//! machine-readable `x-tokuly-error` reason, plus the raw body for non-JSON
//! gateway errors.

pub mod client;
pub mod envelope;
pub mod error;
pub mod json;

pub mod gen;

pub use client::{AccessToken, ResponseStream, TokulyClient, TokulyClientBuilder, DEFAULT_TIMEOUT};
pub use error::{ConnectCode, ErrorDetail, TokulyError};

/// Generated protobuf types, organized by API domain and version.
///
/// For example, identity messages live at
/// `tokuly::gen::tokuly::identity::v1::SignInRequest`.
pub use gen::tokuly;
