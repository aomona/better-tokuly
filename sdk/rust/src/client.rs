//! Async Connect client for the Tokuly API.
//!
//! [`TokulyClient`] speaks the Connect protocol over HTTP:
//!
//! * `POST {base_url}/{fully.qualified.Service}/{Method}`
//! * Connect binary (`application/proto`, `application/connect+proto`) by
//!   default, Connect JSON (`application/json`, `application/connect+json`)
//!   when [`TokulyClientBuilder::use_binary_format`] is disabled.
//! * `Authorization: Bearer <token>` when an access token is configured.
//! * Server-streaming responses decode Connect envelopes incrementally and
//!   surface as [`ResponseStream`]; the stream is not buffered to completion.

use std::pin::Pin;
use std::sync::Arc;
use std::task::{Context, Poll};
use std::time::Duration;

use bytes::Bytes;
use futures_core::Stream;

use crate::envelope::{self, EnvelopeDecoder, Frame};
use crate::error::{ConnectCode, ErrorDetail, TokulyError};
use crate::json;

/// Default per-RPC timeout.
pub const DEFAULT_TIMEOUT: Duration = Duration::from_secs(30);

/// Access token source: a fixed token or a callback invoked before each RPC.
#[derive(Clone)]
pub enum AccessToken {
    /// Fixed bearer token.
    Static(String),
    /// Callback returning the current bearer token, if any.
    Provider(Arc<dyn Fn() -> Option<String> + Send + Sync>),
}

impl std::fmt::Debug for AccessToken {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::Static(_) => f.write_str("Static(<redacted>)"),
            Self::Provider(_) => f.write_str("Provider(..)"),
        }
    }
}

/// Builder for [`TokulyClient`].
#[derive(Debug)]
pub struct TokulyClientBuilder {
    base_url: String,
    access_token: Option<AccessToken>,
    timeout: Duration,
    client_platform: Option<String>,
    extra_headers: Vec<(String, String)>,
    binary: bool,
}

impl TokulyClientBuilder {
    fn new(base_url: impl Into<String>) -> Self {
        Self {
            base_url: base_url.into(),
            access_token: None,
            timeout: DEFAULT_TIMEOUT,
            client_platform: None,
            extra_headers: Vec::new(),
            binary: true,
        }
    }

    /// Sets a fixed bearer token sent as `Authorization: Bearer <token>`.
    pub fn access_token(mut self, token: impl Into<String>) -> Self {
        self.access_token = Some(AccessToken::Static(token.into()));
        self
    }

    /// Sets a token provider called before every RPC.
    ///
    /// The provider is synchronous; perform any refresh outside the call or
    /// cache the current token. Automatic refresh-token rotation is not
    /// handled by the SDK.
    pub fn access_token_provider(
        mut self,
        provider: impl Fn() -> Option<String> + Send + Sync + 'static,
    ) -> Self {
        self.access_token = Some(AccessToken::Provider(Arc::new(provider)));
        self
    }

    /// Sets the per-RPC timeout (applied to the whole response, including
    /// streamed bodies).
    pub fn timeout(mut self, timeout: Duration) -> Self {
        self.timeout = timeout;
        self
    }

    /// Sets the value sent as the `x-tokuly-client` header.
    pub fn client_platform(mut self, platform: impl Into<String>) -> Self {
        self.client_platform = Some(platform.into());
        self
    }

    /// Adds an extra header sent with every RPC.
    pub fn header(mut self, name: impl Into<String>, value: impl Into<String>) -> Self {
        self.extra_headers.push((name.into(), value.into()));
        self
    }

    /// Selects Connect binary (`true`, the default) or Connect JSON
    /// (`false`, useful for debugging and minimal runtimes).
    pub fn use_binary_format(mut self, binary: bool) -> Self {
        self.binary = binary;
        self
    }

    /// Builds the client.
    pub fn build(self) -> Result<TokulyClient, TokulyError> {
        TokulyClient::from_builder(self)
    }
}

/// Async Tokuly API client.
///
/// Obtain typed per-service clients through the generated accessors such as
/// [`TokulyClient::auth_service`], or use [`TokulyClient::call_unary`] and
/// [`TokulyClient::call_streaming`] directly as a low-level escape hatch that
/// still covers every RPC in the catalog.
#[derive(Debug, Clone)]
pub struct TokulyClient {
    base_url: String,
    http: reqwest::Client,
    access_token: Option<AccessToken>,
    timeout: Duration,
    client_platform: Option<String>,
    extra_headers: Vec<(String, String)>,
    binary: bool,
}

impl TokulyClient {
    /// Creates a client with default options.
    pub fn new(base_url: impl Into<String>) -> Result<Self, TokulyError> {
        Self::builder(base_url).build()
    }

    /// Starts a builder for `base_url` (for example `https://api.tokuly.com`).
    pub fn builder(base_url: impl Into<String>) -> TokulyClientBuilder {
        TokulyClientBuilder::new(base_url)
    }

    fn from_builder(builder: TokulyClientBuilder) -> Result<Self, TokulyError> {
        let base_url = builder.base_url.trim_end_matches('/').to_owned();
        if base_url.is_empty() {
            return Err(TokulyError::local(
                ConnectCode::InvalidArgument,
                "base_url is required",
            ));
        }
        let http = reqwest::Client::builder().build().map_err(|error| {
            TokulyError::local(ConnectCode::Internal, format!("http client: {error}"))
        })?;
        Ok(Self {
            base_url,
            http,
            access_token: builder.access_token,
            timeout: builder.timeout,
            client_platform: builder.client_platform,
            extra_headers: builder.extra_headers,
            binary: builder.binary,
        })
    }

    /// Base URL RPCs are sent to.
    pub fn base_url(&self) -> &str {
        &self.base_url
    }

    /// Whether Connect binary framing is used.
    pub fn uses_binary_format(&self) -> bool {
        self.binary
    }

    fn token(&self) -> Option<String> {
        match &self.access_token {
            None => None,
            Some(AccessToken::Static(token)) => Some(token.clone()),
            Some(AccessToken::Provider(provider)) => provider(),
        }
    }

    fn unary_content_type(&self) -> &'static str {
        if self.binary {
            "application/proto"
        } else {
            "application/json"
        }
    }

    fn stream_content_type(&self) -> &'static str {
        if self.binary {
            "application/connect+proto"
        } else {
            "application/connect+json"
        }
    }

    fn request_builder(
        &self,
        service: &str,
        method: &str,
        content_type: &str,
    ) -> reqwest::RequestBuilder {
        let url = format!("{}/{service}/{method}", self.base_url);
        let mut builder = self
            .http
            .post(url)
            .timeout(self.timeout)
            .header("content-type", content_type)
            .header("connect-protocol-version", "1");
        if let Some(token) = self.token() {
            builder = builder.bearer_auth(token);
        }
        if let Some(platform) = &self.client_platform {
            builder = builder.header("x-tokuly-client", platform.clone());
        }
        for (name, value) in &self.extra_headers {
            builder = builder.header(name.clone(), value.clone());
        }
        builder
    }

    /// Calls a unary RPC with generated message types.
    ///
    /// Prefer the typed per-service clients (for example
    /// `client.auth_service().sign_in(request)`); this method is the
    /// escape hatch that also covers any RPC by name.
    pub async fn call_unary<Q, R>(
        &self,
        service: &str,
        method: &str,
        request_type: &str,
        response_type: &str,
        request: &Q,
    ) -> Result<R, TokulyError>
    where
        Q: prost::Message,
        R: prost::Message + Default,
    {
        let body = json::encode_request(request, request_type, self.binary)?;
        let response = self
            .request_builder(service, method, self.unary_content_type())
            .body(body)
            .send()
            .await
            .map_err(transport_error)?;
        let status = response.status().as_u16();
        let metadata = headers_snapshot(response.headers());
        let content_type = content_type_of(response.headers());
        let bytes = response.bytes().await.map_err(transport_error)?;
        if response_ok(status) {
            json::decode_response(&bytes, response_type, self.binary).map_err(|error| {
                if self.binary && !content_type.contains("proto") {
                    TokulyError::connect(
                        Some(status),
                        ConnectCode::Internal,
                        format!("expected protobuf response, got content-type `{content_type}`"),
                        Vec::new(),
                        metadata,
                    )
                } else {
                    error
                }
            })
        } else {
            Err(decode_error(status, &content_type, &bytes, &metadata))
        }
    }

    /// Calls a server-streaming RPC with generated message types.
    ///
    /// Returns a [`ResponseStream`] that yields each response message as it
    /// arrives. A Connect error delivered in the end frame surfaces as the
    /// final `Err` item after any messages already received.
    pub async fn call_streaming<Q, R>(
        &self,
        service: &str,
        method: &str,
        request_type: &str,
        response_type: &str,
        request: &Q,
    ) -> Result<ResponseStream<R>, TokulyError>
    where
        Q: prost::Message,
        R: prost::Message + Default + Send + 'static,
    {
        let payload = json::encode_request(request, request_type, self.binary)?;
        let response = self
            .request_builder(service, method, self.stream_content_type())
            .body(envelope::encode_data(&payload))
            .send()
            .await
            .map_err(transport_error)?;
        let status = response.status().as_u16();
        let metadata = headers_snapshot(response.headers());
        let content_type = content_type_of(response.headers());
        if !response_ok(status) {
            let bytes = response.bytes().await.map_err(transport_error)?;
            return Err(decode_error(status, &content_type, &bytes, &metadata));
        }
        if !content_type.contains("connect+") {
            let bytes = response.bytes().await.map_err(transport_error)?;
            let mut error = TokulyError::connect(
                Some(status),
                ConnectCode::Internal,
                format!("expected Connect streaming response, got content-type `{content_type}`"),
                Vec::new(),
                metadata,
            );
            error.raw_body = String::from_utf8(bytes.to_vec()).ok();
            return Err(error);
        }
        let response_type = response_type.to_owned();
        let (sender, receiver) = tokio::sync::mpsc::unbounded_channel();
        tokio::spawn(async move {
            pump_stream(response, metadata, sender).await;
        });
        Ok(ResponseStream::new(receiver).with_format(response_type, self.binary))
    }

    /// Calls a unary RPC with a raw protoJSON body, returning the raw
    /// protoJSON response.
    ///
    /// Dynamic escape hatch for tooling; typed clients are preferred.
    pub async fn call_unary_json(
        &self,
        service: &str,
        method: &str,
        request: serde_json::Value,
    ) -> Result<serde_json::Value, TokulyError> {
        let body = serde_json::to_vec(&request).map_err(|error| {
            TokulyError::local(
                ConnectCode::Internal,
                format!("failed to render JSON: {error}"),
            )
        })?;
        let response = self
            .request_builder(service, method, "application/json")
            .body(body)
            .send()
            .await
            .map_err(transport_error)?;
        let status = response.status().as_u16();
        let metadata = headers_snapshot(response.headers());
        let content_type = content_type_of(response.headers());
        let bytes = response.bytes().await.map_err(transport_error)?;
        if response_ok(status) {
            serde_json::from_slice(&bytes).map_err(|error| {
                TokulyError::connect(
                    Some(status),
                    ConnectCode::Internal,
                    format!("response is not valid JSON: {error}"),
                    Vec::new(),
                    metadata,
                )
            })
        } else {
            Err(decode_error(status, &content_type, &bytes, &metadata))
        }
    }
}

async fn pump_stream(
    mut response: reqwest::Response,
    metadata: Vec<(String, String)>,
    sender: tokio::sync::mpsc::UnboundedSender<Result<Vec<u8>, TokulyError>>,
) {
    let mut decoder = EnvelopeDecoder::new();
    loop {
        let chunk = match response.chunk().await {
            Ok(Some(chunk)) => chunk,
            Ok(None) => break,
            Err(error) => {
                let _ = sender.send(Err(transport_error(error)));
                return;
            }
        };
        let frames = match decoder.push(&chunk) {
            Ok(frames) => frames,
            Err(error) => {
                let _ = sender.send(Err(error));
                return;
            }
        };
        for frame in frames {
            match frame {
                Frame::Data(payload) => {
                    if sender.send(Ok(payload)).is_err() {
                        return;
                    }
                }
                Frame::End(payload) => {
                    let end = match envelope::parse_end_frame(&payload) {
                        Ok(end) => end,
                        Err(error) => {
                            let _ = sender.send(Err(error));
                            return;
                        }
                    };
                    let mut merged = metadata.clone();
                    merged.extend(end.metadata);
                    if let Some(error) = end.error {
                        let connect = TokulyError::connect(
                            Some(200),
                            ConnectCode::parse(&error.code),
                            if error.message.is_empty() {
                                format!("stream failed with code `{}`", error.code)
                            } else {
                                error.message
                            },
                            error.details,
                            merged,
                        );
                        let _ = sender.send(Err(connect));
                    }
                    check_finish(decoder, &sender);
                    return;
                }
            }
        }
    }
    let _ = sender.send(Err(TokulyError::local(
        ConnectCode::Internal,
        "stream ended without a Connect end frame",
    )));
}

fn check_finish(
    decoder: EnvelopeDecoder,
    sender: &tokio::sync::mpsc::UnboundedSender<Result<Vec<u8>, TokulyError>>,
) {
    if let Err(error) = decoder.finish() {
        let _ = sender.send(Err(error));
    }
}

fn response_ok(status: u16) -> bool {
    (200..300).contains(&status)
}

fn transport_error(error: reqwest::Error) -> TokulyError {
    if error.is_timeout() {
        TokulyError::local(
            ConnectCode::DeadlineExceeded,
            format!("rpc timed out: {error}"),
        )
    } else if error.is_connect() || error.is_request() || error.is_body() || error.is_decode() {
        TokulyError::local(
            ConnectCode::Unavailable,
            format!("transport error: {error}"),
        )
    } else {
        TokulyError::local(ConnectCode::Unknown, format!("http error: {error}"))
    }
}

fn headers_snapshot(headers: &reqwest::header::HeaderMap) -> Vec<(String, String)> {
    let mut out = Vec::new();
    for name in headers.keys() {
        for value in headers.get_all(name) {
            out.push((
                name.as_str().to_lowercase(),
                value.to_str().unwrap_or("").to_owned(),
            ));
        }
    }
    out
}

fn content_type_of(headers: &reqwest::header::HeaderMap) -> String {
    headers
        .get(reqwest::header::CONTENT_TYPE)
        .and_then(|value| value.to_str().ok())
        .unwrap_or("")
        .to_owned()
}

/// Decodes a non-2xx response into a [`TokulyError`], preserving Connect
/// code/message/details, the `x-tokuly-error` reason and raw bodies.
pub fn decode_error(
    status: u16,
    content_type: &str,
    body: &Bytes,
    metadata: &[(String, String)],
) -> TokulyError {
    if content_type.contains("json") {
        match serde_json::from_slice::<serde_json::Value>(body) {
            Ok(value) => {
                let code = value
                    .get("code")
                    .and_then(|code| code.as_str())
                    .unwrap_or("unknown");
                let message = value
                    .get("message")
                    .and_then(|message| message.as_str())
                    .unwrap_or("")
                    .to_owned();
                let details = value
                    .get("details")
                    .and_then(|details| details.as_array())
                    .map(|details| {
                        details
                            .iter()
                            .map(|detail| ErrorDetail {
                                type_url: detail
                                    .get("type")
                                    .and_then(|value| value.as_str())
                                    .unwrap_or("")
                                    .to_owned(),
                                value: detail
                                    .get("value")
                                    .cloned()
                                    .unwrap_or(serde_json::Value::Null),
                            })
                            .collect()
                    })
                    .unwrap_or_default();
                TokulyError::connect(
                    Some(status),
                    ConnectCode::parse(code),
                    if message.is_empty() {
                        format!("rpc failed with code `{code}` (status {status})")
                    } else {
                        message
                    },
                    details,
                    metadata.to_vec(),
                )
            }
            Err(_) => raw_error(status, body, metadata),
        }
    } else {
        raw_error(status, body, metadata)
    }
}

fn raw_error(status: u16, body: &Bytes, metadata: &[(String, String)]) -> TokulyError {
    let mut error = TokulyError::connect(
        Some(status),
        ConnectCode::Unavailable,
        format!("non-JSON error response (status {status})"),
        Vec::new(),
        metadata.to_vec(),
    );
    error.raw_body = String::from_utf8(body.to_vec())
        .ok()
        .map(|text| text.chars().take(4096).collect());
    error
}

/// Incrementally decoded messages of one server-streaming RPC.
///
/// Each item is either the next response message or, as the final item, the
/// Connect error carried by the end frame. Dropping the stream cancels the
/// underlying request.
pub struct ResponseStream<T> {
    receiver: tokio::sync::mpsc::UnboundedReceiver<Result<Vec<u8>, TokulyError>>,
    response_type: Option<String>,
    binary: bool,
    marker: std::marker::PhantomData<fn() -> T>,
}

impl<T> ResponseStream<T> {
    pub(crate) fn new(
        receiver: tokio::sync::mpsc::UnboundedReceiver<Result<Vec<u8>, TokulyError>>,
    ) -> Self {
        Self {
            receiver,
            response_type: None,
            binary: true,
            marker: std::marker::PhantomData,
        }
    }

    pub(crate) fn with_format(mut self, response_type: impl Into<String>, binary: bool) -> Self {
        self.response_type = Some(response_type.into());
        self.binary = binary;
        self
    }
}

impl<T> std::fmt::Debug for ResponseStream<T> {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("ResponseStream").finish_non_exhaustive()
    }
}

impl<T> Stream for ResponseStream<T>
where
    T: prost::Message + Default,
{
    type Item = Result<T, TokulyError>;

    fn poll_next(mut self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Option<Self::Item>> {
        match self.receiver.poll_recv(cx) {
            Poll::Ready(None) => Poll::Ready(None),
            Poll::Ready(Some(Err(error))) => Poll::Ready(Some(Err(error))),
            Poll::Ready(Some(Ok(payload))) => {
                let name = self.response_type.clone().unwrap_or_default();
                let decoded = if self.binary {
                    T::decode(payload.as_slice()).map_err(|error| {
                        TokulyError::local(
                            ConnectCode::Internal,
                            format!("stream message does not match {name}: {error}"),
                        )
                    })
                } else {
                    serde_json::from_slice::<serde_json::Value>(&payload)
                        .map_err(|error| {
                            TokulyError::local(
                                ConnectCode::Internal,
                                format!("stream message is not valid JSON: {error}"),
                            )
                        })
                        .and_then(|value| json::from_json_value(value, &name))
                };
                Poll::Ready(Some(decoded))
            }
            Poll::Pending => Poll::Pending,
        }
    }
}
