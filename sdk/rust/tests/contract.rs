//! Contract tests: the Rust SDK against the language-neutral wire vectors.
//!
//! The vectors live in `sdk/contract/cases.json` and cover unary success,
//! Connect errors, non-JSON gateway errors and server-streaming success and
//! failure. A local axum mock server implements the Connect unary and
//! streaming framing (binary and JSON), records every request, and exposes
//! the log at `GET /__contract/requests`, mirroring `mock-server.mjs`.

use std::collections::HashMap;
use std::sync::{Arc, Mutex};

use axum::body::Bytes;
use axum::extract::State;
use axum::http::{HeaderMap, StatusCode};
use axum::response::IntoResponse;
use axum::routing::{get, post};
use futures_util::StreamExt;
use prost::Message;
use prost_reflect::{DynamicMessage, MessageDescriptor};
use serde::Deserialize;

use tokuly::envelope::{EnvelopeDecoder, Frame};
use tokuly::gen::catalog;
use tokuly::{json, TokulyClient};

const CASES_PATH: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../contract/cases.json");

#[derive(Debug, Clone, Deserialize)]
struct Document {
    cases: Vec<Case>,
}

#[derive(Debug, Clone, Deserialize)]
struct Case {
    id: String,
    request: CaseRequest,
    response: CaseResponse,
    expect: CaseExpect,
}

#[derive(Debug, Clone, Deserialize)]
#[allow(non_snake_case, dead_code)]
struct CaseRequest {
    service: String,
    method: String,
    path: String,
    body: serde_json::Value,
    #[serde(default)]
    #[allow(dead_code)]
    contentType: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[allow(non_snake_case)]
struct CaseResponse {
    status: u16,
    #[serde(default)]
    headers: HashMap<String, String>,
    #[serde(default)]
    body: Option<serde_json::Value>,
    #[serde(default)]
    bodyText: Option<String>,
    #[serde(default)]
    stream: Option<CaseStream>,
}

#[derive(Debug, Clone, Deserialize)]
struct CaseStream {
    #[serde(default)]
    messages: Vec<serde_json::Value>,
    #[serde(default)]
    end: serde_json::Value,
}

#[derive(Debug, Clone, Deserialize)]
#[allow(non_snake_case, dead_code)]
struct CaseExpect {
    kind: String,
    #[serde(default)]
    requiredRequestHeaders: HashMap<String, String>,
    #[serde(default)]
    status: Option<u16>,
    #[serde(default)]
    code: Option<String>,
    #[serde(default)]
    message: Option<String>,
    #[serde(default)]
    reason: Option<String>,
    #[serde(default)]
    rawBody: Option<String>,
    #[serde(default)]
    messageCount: Option<usize>,
}

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
struct Recorded {
    method: String,
    path: String,
    headers: Vec<(String, String)>,
    body: serde_json::Value,
}

#[derive(Debug, Clone)]
struct Route {
    case: Case,
    request_type: String,
    response_type: String,
    streaming: bool,
}

#[derive(Clone)]
struct AppState {
    routes: HashMap<String, Route>,
    records: Arc<Mutex<Vec<Recorded>>>,
}

fn load_document() -> Document {
    let text = std::fs::read_to_string(CASES_PATH).expect("cases.json must exist");
    serde_json::from_str(&text).expect("cases.json must parse")
}

fn descriptor(name: &str) -> MessageDescriptor {
    json::message_descriptor(name).expect("message must be in descriptor pool")
}

/// Normalizes protoJSON through the schema so explicit proto3 defaults
/// (which the wire legitimately drops) compare equal.
fn normalize(value: &serde_json::Value, type_name: &str) -> serde_json::Value {
    let desc = descriptor(type_name);
    let dynamic = DynamicMessage::deserialize(desc, value.clone()).expect("valid protoJSON");
    serde_json::to_value(&dynamic).expect("serializable")
}

fn request_message(ct: &str, body: &[u8], request_type: &str) -> Result<serde_json::Value, String> {
    let desc = descriptor(request_type);
    if ct.contains("connect+") {
        let mut decoder = EnvelopeDecoder::new();
        let frames = decoder.push(body).map_err(|error| error.to_string())?;
        let first = frames
            .iter()
            .find_map(|frame| match frame {
                Frame::Data(payload) => Some(payload),
                Frame::End(_) => None,
            })
            .ok_or_else(|| "no data frame in streaming request".to_owned())?;
        decode_payload(ct, first, &desc)
    } else {
        decode_payload(ct, body, &desc)
    }
}

fn decode_payload(
    ct: &str,
    payload: &[u8],
    desc: &MessageDescriptor,
) -> Result<serde_json::Value, String> {
    if ct.contains("proto") {
        let dynamic = DynamicMessage::decode(desc.clone(), bytes::Bytes::from(payload.to_vec()))
            .map_err(|error| error.to_string())?;
        serde_json::to_value(&dynamic).map_err(|error| error.to_string())
    } else {
        let value: serde_json::Value =
            serde_json::from_slice(payload).map_err(|error| error.to_string())?;
        Ok(normalize(&value, desc.full_name()))
    }
}

fn dynamic_from_json(type_name: &str, body: &serde_json::Value) -> DynamicMessage {
    DynamicMessage::deserialize(descriptor(type_name), body.clone()).expect("valid protoJSON")
}

async fn fallback_handler(
    State(state): State<AppState>,
    request: axum::extract::Request,
) -> impl IntoResponse {
    let path = request.uri().path().to_owned();
    let (mut parts, body) = request.into_parts();
    let headers = std::mem::take(&mut parts.headers);
    let bytes = match axum::body::to_bytes(body, 64 * 1024 * 1024).await {
        Ok(bytes) => bytes,
        Err(_) => return StatusCode::BAD_REQUEST.into_response(),
    };
    rpc_by_path(state, path, headers, bytes).await
}

fn header_list(headers: &HeaderMap) -> Vec<(String, String)> {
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

fn content_type(headers: &HeaderMap) -> String {
    headers
        .get("content-type")
        .and_then(|value| value.to_str().ok())
        .unwrap_or("")
        .to_owned()
}

async fn rpc_by_path(
    state: AppState,
    path: String,
    headers: HeaderMap,
    body: Bytes,
) -> axum::response::Response {
    let Some(route) = state.routes.get(&path) else {
        return (StatusCode::NOT_FOUND, "unknown contract path").into_response();
    };
    let request_ct = content_type(&headers);
    let decoded = match request_message(&request_ct, &body, &route.request_type) {
        Ok(value) => value,
        Err(error) => {
            return (
                StatusCode::BAD_REQUEST,
                format!("mock could not decode request: {error}"),
            )
                .into_response();
        }
    };
    state.records.lock().unwrap().push(Recorded {
        method: "POST".to_owned(),
        path: path.clone(),
        headers: header_list(&headers),
        body: decoded,
    });

    let response = &route.case.response;
    let body_json = response.body.clone().unwrap_or(serde_json::Value::Null);
    if response.status != 200 {
        if let Some(raw) = &response.bodyText {
            let mut builder = axum::response::Response::builder().status(response.status);
            for (name, value) in &response.headers {
                builder = builder.header(name, value);
            }
            return builder.body(axum::body::Body::from(raw.clone())).unwrap();
        }
        let mut builder = axum::response::Response::builder().status(response.status);
        let mut has_content_type = false;
        for (name, value) in &response.headers {
            if name.eq_ignore_ascii_case("content-type") {
                has_content_type = true;
            }
            builder = builder.header(name, value);
        }
        if !has_content_type {
            builder = builder.header("content-type", "application/json");
        }
        return builder
            .body(axum::body::Body::from(body_json.to_string()))
            .unwrap();
    }

    let binary = request_ct.contains("proto");
    if route.streaming {
        let stream = response.stream.clone().unwrap_or(CaseStream {
            messages: Vec::new(),
            end: serde_json::json!({}),
        });
        let mut out = Vec::new();
        for message in &stream.messages {
            let dynamic = dynamic_from_json(&route.response_type, message);
            let payload = if binary {
                dynamic.encode_to_vec()
            } else {
                serde_json::to_vec(&serde_json::to_value(&dynamic).unwrap()).unwrap()
            };
            out.extend_from_slice(&tokuly::envelope::encode_data(&payload));
        }
        let end_payload = if stream.end.get("error").is_some() {
            stream.end.to_string().into_bytes()
        } else {
            b"{}".to_vec()
        };
        out.extend_from_slice(&tokuly::envelope::encode_end(&end_payload));
        let ct = if binary {
            "application/connect+proto"
        } else {
            "application/connect+json"
        };
        let mut builder = axum::response::Response::builder()
            .status(response.status)
            .header("content-type", ct);
        for (name, value) in &response.headers {
            if !name.eq_ignore_ascii_case("content-type") {
                builder = builder.header(name, value);
            }
        }
        return builder.body(axum::body::Body::from(out)).unwrap();
    }

    let dynamic = dynamic_from_json(&route.response_type, &body_json);
    if binary {
        axum::response::Response::builder()
            .status(response.status)
            .header("content-type", "application/proto")
            .body(axum::body::Body::from(dynamic.encode_to_vec()))
            .unwrap()
    } else {
        axum::response::Response::builder()
            .status(response.status)
            .header("content-type", "application/json")
            .body(axum::body::Body::from(
                serde_json::to_value(&dynamic).unwrap().to_string(),
            ))
            .unwrap()
    }
}

async fn reset_handler(State(state): State<AppState>) -> impl IntoResponse {
    state.records.lock().unwrap().clear();
    "{}"
}

async fn requests_handler(State(state): State<AppState>) -> impl IntoResponse {
    let records = state.records.lock().unwrap().clone();
    axum::Json(records)
}

fn path_extractor(state: AppState) -> axum::Router {
    axum::Router::new()
        .route("/__contract/requests", get(requests_handler))
        .route("/__contract/reset", post(reset_handler))
        .fallback(fallback_handler)
        .with_state(state)
}

async fn start_mock() -> (String, reqwest::Client) {
    let document = load_document();
    let mut routes = HashMap::new();
    for case in &document.cases {
        let info = catalog::RPCS
            .iter()
            .find(|info| info.path == case.request.path)
            .unwrap_or_else(|| panic!("catalog must contain {}", case.request.path));
        routes.insert(
            case.request.path.clone(),
            Route {
                case: case.clone(),
                request_type: info.request.to_owned(),
                response_type: info.response.to_owned(),
                streaming: info.server_streaming,
            },
        );
    }
    let state = AppState {
        routes,
        records: Arc::new(Mutex::new(Vec::new())),
    };
    let app = path_extractor(state);
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let url = format!("http://{}", listener.local_addr().unwrap());
    tokio::spawn(async move {
        axum::serve(listener, app).await.unwrap();
    });
    (url, reqwest::Client::new())
}

async fn recorded_requests(http: &reqwest::Client, base: &str) -> Vec<Recorded> {
    let body = http
        .get(format!("{base}/__contract/requests"))
        .send()
        .await
        .unwrap()
        .bytes()
        .await
        .unwrap();
    serde_json::from_slice(&body).unwrap()
}

fn recorded_header<'a>(record: &'a Recorded, name: &str) -> Option<&'a str> {
    record
        .headers
        .iter()
        .find(|(key, _)| key == name)
        .map(|(_, value)| value.as_str())
}

/// Asserts the `requiredRequestHeaders` vector of a contract case against the
/// recorded request, and returns the case for further `expect` assertions.
fn expect_case(case_id: &str, record: &Recorded) -> CaseExpect {
    let document = load_document();
    let case = document
        .cases
        .iter()
        .find(|case| case.id == case_id)
        .expect("known case");
    for (name, value) in &case.expect.requiredRequestHeaders {
        assert_eq!(
            recorded_header(record, name),
            Some(value.as_str()),
            "required request header {name} for case {case_id}"
        );
    }
    case.expect.clone()
}

fn binary_client(base: &str) -> TokulyClient {
    TokulyClient::builder(base).build().unwrap()
}

fn json_client(base: &str) -> TokulyClient {
    TokulyClient::builder(base)
        .use_binary_format(false)
        .access_token("contract-token")
        .build()
        .unwrap()
}

#[tokio::test]
async fn auth_capabilities_json_headers_and_token() {
    let (base, http) = start_mock().await;
    let client = json_client(&base);
    let response = client
        .auth_service()
        .get_auth_capabilities(tokuly::gen::tokuly::identity::v1::GetAuthCapabilitiesRequest {})
        .await
        .unwrap();
    assert!(response
        .capabilities
        .map(|caps| caps.passkeys_available)
        .unwrap_or(false));

    let records = recorded_requests(&http, &base).await;
    assert_eq!(records.len(), 1);
    let record = &records[0];
    assert_eq!(
        record.path,
        "/tokuly.identity.v1.AuthService/GetAuthCapabilities"
    );
    expect_case("auth-capabilities-success", record);
    assert_eq!(record.body, serde_json::json!({}));
}

#[tokio::test]
async fn sign_in_binary_nested_enum_and_message() {
    let (base, http) = start_mock().await;
    let client = binary_client(&base);
    let body = serde_json::json!({
        "identifier": "alice",
        "password": "secret",
        "client": {
            "platform": "PLATFORM_ANDROID",
            "deviceName": "Pixel 10",
            "appVersion": "1.0.0",
            "deviceId": "device-1",
            "locale": "ja-JP",
            "timeZone": "Asia/Tokyo"
        },
        "addAccount": false
    });
    let request: tokuly::gen::tokuly::identity::v1::SignInRequest =
        json::from_json_value(body.clone(), "tokuly.identity.v1.SignInRequest").unwrap();
    let response = client.auth_service().sign_in(request).await.unwrap();
    assert_eq!(response.access_token, "access-token");
    assert_eq!(response.refresh_token, "refresh-token");

    let records = recorded_requests(&http, &base).await;
    assert_eq!(records.len(), 1);
    assert_eq!(
        recorded_header(&records[0], "content-type"),
        Some("application/proto")
    );
    assert_eq!(
        records[0].body,
        normalize(&body, "tokuly.identity.v1.SignInRequest")
    );
}

#[tokio::test]
async fn update_space_json_timestamp_repeated_and_enum() {
    let (base, http) = start_mock().await;
    let client = json_client(&base);
    let body = serde_json::json!({
        "spaceId": "space-1",
        "title": "勉強会",
        "tags": ["study", "friends"],
        "setTags": true,
        "audience": "SPACE_AUDIENCE_FRIENDS",
        "scheduledAt": "2026-12-01T10:00:00Z"
    });
    let request: tokuly::gen::tokuly::spaces::v1::UpdateSpaceRequest =
        json::from_json_value(body.clone(), "tokuly.spaces.v1.UpdateSpaceRequest").unwrap();
    let response = client.space_service().update_space(request).await.unwrap();
    assert_eq!(
        json::to_json_value(&response, "tokuly.spaces.v1.UpdateSpaceResponse").unwrap(),
        serde_json::json!({})
    );

    let records = recorded_requests(&http, &base).await;
    assert_eq!(
        records[0].body,
        normalize(&body, "tokuly.spaces.v1.UpdateSpaceRequest")
    );
}

#[tokio::test]
async fn follow_prefs_int64_and_bytes_round_trip() {
    let (base, _http) = start_mock().await;
    // int64 arrives as a protoJSON string and survives the binary round trip.
    let client = binary_client(&base);
    let body = serde_json::json!({
        "userId": "user-1",
        "muted": true,
        "muteSeconds": "3600",
        "notifyLevel": "FOLLOW_NOTIFY_LEVEL_ALL"
    });
    let request: tokuly::gen::tokuly::social::v1::UpdateFollowPrefsRequest =
        json::from_json_value(body, "tokuly.social.v1.UpdateFollowPrefsRequest").unwrap();
    assert_eq!(request.mute_seconds, 3600);
    client
        .follow_service()
        .update_follow_prefs(request)
        .await
        .unwrap();

    // bytes arrive as base64 and decode to the raw image bytes.
    let image = serde_json::json!({ "image": "AQID" });
    let cut: tokuly::gen::tokuly::stamp::v1::CutOutSubjectRequest =
        json::from_json_value(image, "tokuly.stamp.v1.CutOutSubjectRequest").unwrap();
    assert_eq!(cut.image, vec![1u8, 2, 3]);
    client
        .stamp_library_service()
        .cut_out_subject(cut)
        .await
        .unwrap();
}

#[tokio::test]
async fn block_sender_oneof_stays_single_member() {
    let (base, http) = start_mock().await;
    let client = binary_client(&base);
    let body = serde_json::json!({ "questionId": "question-1" });
    let request: tokuly::gen::tokuly::ask::v1::BlockSenderRequest =
        json::from_json_value(body.clone(), "tokuly.ask.v1.BlockSenderRequest").unwrap();
    client
        .question_box_service()
        .block_sender(request)
        .await
        .unwrap();

    let records = recorded_requests(&http, &base).await;
    assert_eq!(
        records[0].body,
        normalize(&body, "tokuly.ask.v1.BlockSenderRequest")
    );
}

#[tokio::test]
async fn connect_error_keeps_code_message_details_and_reason() {
    let (base, _http) = start_mock().await;
    let client = json_client(&base);
    let request = tokuly::gen::tokuly::identity::v1::CheckHandleRequest {
        handle: "rate-limited".to_owned(),
    };
    let error = client
        .auth_service()
        .check_handle(request)
        .await
        .unwrap_err();
    let document = load_document();
    let expect = &document
        .cases
        .iter()
        .find(|case| case.id == "connect-error")
        .expect("known case")
        .expect;
    assert_eq!(error.http_status, expect.status);
    assert_eq!(
        error.code,
        tokuly::ConnectCode::parse(expect.code.as_deref().unwrap())
    );
    assert!(error.message.contains(expect.message.as_deref().unwrap()));
    assert_eq!(error.details.len(), 1);
    assert_eq!(error.details[0].type_url, "google.protobuf.StringValue");
    assert_eq!(error.details[0].value, serde_json::json!("RATE_LIMITED"));
    assert_eq!(error.tokuly_reason.as_deref(), expect.reason.as_deref());
}

#[tokio::test]
async fn non_json_gateway_error_keeps_status_and_raw_body() {
    let (base, _http) = start_mock().await;
    let client = binary_client(&base);
    let request = tokuly::gen::tokuly::identity::v1::VerifyEmailRequest {
        token: "gateway-error".to_owned(),
    };
    let error = client
        .auth_service()
        .verify_email(request)
        .await
        .unwrap_err();
    let document = load_document();
    let expect = &document
        .cases
        .iter()
        .find(|case| case.id == "non-json-error")
        .expect("known case")
        .expect;
    assert_eq!(error.http_status, expect.status);
    assert_eq!(error.raw_body.as_deref(), expect.rawBody.as_deref());
}

#[tokio::test]
async fn streaming_success_yields_messages_incrementally() {
    let (base, http) = start_mock().await;
    // JSON transport: matches the contract's required request headers.
    let client = json_client(&base);
    let mut stream = client
        .location_service()
        .watch_friend_locations(tokuly::gen::tokuly::geo::v1::WatchFriendLocationsRequest {})
        .await
        .unwrap();
    let mut user_ids = Vec::new();
    while let Some(message) = stream.next().await {
        let response = message.unwrap();
        let value =
            json::to_json_value(&response, "tokuly.geo.v1.WatchFriendLocationsResponse").unwrap();
        user_ids.push(value["location"]["userId"].as_str().unwrap().to_owned());
    }
    assert_eq!(user_ids, vec!["user-1".to_owned(), "user-2".to_owned()]);

    let records = recorded_requests(&http, &base).await;
    assert_eq!(records.len(), 1);
    let expect = expect_case("watch-friend-locations-stream", &records[0]);
    assert_eq!(user_ids.len(), expect.messageCount.unwrap());

    // Binary transport decodes the same frames.
    let binary = binary_client(&base);
    let mut stream = binary
        .location_service()
        .watch_friend_locations(tokuly::gen::tokuly::geo::v1::WatchFriendLocationsRequest {})
        .await
        .unwrap();
    let mut count = 0;
    while let Some(message) = stream.next().await {
        message.unwrap();
        count += 1;
    }
    assert_eq!(count, 2);
    let records = recorded_requests(&http, &base).await;
    assert_eq!(
        recorded_header(&records[1], "content-type"),
        Some("application/connect+proto")
    );
}

#[tokio::test]
async fn streaming_end_frame_error_surfaces_after_messages() {
    let (base, _http) = start_mock().await;
    let client = json_client(&base);
    let request = tokuly::gen::tokuly::geo::v1::WatchLiveShareRequest {
        token: "expired-token".to_owned(),
    };
    let mut stream = client
        .location_service()
        .watch_live_share(request)
        .await
        .unwrap();
    let error = stream.next().await.expect("end-frame error").unwrap_err();
    let document = load_document();
    let expect = &document
        .cases
        .iter()
        .find(|case| case.id == "watch-friend-locations-stream-error")
        .expect("known case")
        .expect;
    assert_eq!(
        error.code,
        tokuly::ConnectCode::parse(expect.code.as_deref().unwrap())
    );
    assert!(error.message.contains(expect.message.as_deref().unwrap()));
}

#[tokio::test]
async fn catalog_pool_and_ir_agree_on_coverage() {
    // Counts are derived from the catalog itself, never hard-coded: the test
    // fails on drift between generated code, the descriptor pool and
    // `sdk/catalog/rpcs.json` without freezing today's totals in source.
    let catalog_doc: serde_json::Value = serde_json::from_str(
        &std::fs::read_to_string(concat!(env!("CARGO_MANIFEST_DIR"), "/../catalog/rpcs.json"))
            .unwrap(),
    )
    .unwrap();
    let want_services = catalog_doc["serviceCount"].as_u64().unwrap() as usize;
    let want_methods = catalog_doc["methodCount"].as_u64().unwrap() as usize;
    let want_streaming = catalog_doc["services"]
        .as_array()
        .unwrap()
        .iter()
        .flat_map(|service| service["methods"].as_array().unwrap())
        .filter(|method| method["kind"] == "server_streaming")
        .count();

    assert_eq!(catalog::SERVICE_COUNT, want_services);
    assert_eq!(catalog::METHOD_COUNT, want_methods);
    assert_eq!(catalog::SERVICES.len(), want_services);
    assert_eq!(catalog::RPCS.len(), want_methods);
    assert_eq!(json::service_count(), want_services);
    assert_eq!(json::method_count(), want_methods);

    let api: serde_json::Value = serde_json::from_str(
        &std::fs::read_to_string(concat!(env!("CARGO_MANIFEST_DIR"), "/../ir/api.json")).unwrap(),
    )
    .unwrap();
    assert_eq!(
        catalog::DESCRIPTOR_SHA256,
        api["descriptorSha256"].as_str().unwrap()
    );
    assert_eq!(
        catalog::DESCRIPTOR_SHA256,
        catalog_doc["descriptorSha256"].as_str().unwrap()
    );

    let mut streaming = 0;
    for rpc in catalog::RPCS {
        let service = json::message_descriptor(rpc.request).unwrap_or_else(|_| {
            panic!("request type {} must resolve", rpc.request);
        });
        let _ = service;
        assert!(!rpc.service.is_empty() && !rpc.method.is_empty());
        assert!(rpc.path.starts_with('/'));
        if rpc.server_streaming {
            streaming += 1;
        }
    }
    assert_eq!(streaming, want_streaming);
}
