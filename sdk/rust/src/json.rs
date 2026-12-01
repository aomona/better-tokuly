//! Protobuf binary and protoJSON mapping.
//!
//! Binary Connect traffic uses the generated [`prost::Message`] types
//! directly. protoJSON traffic is transcoded through descriptors from the
//! same compiler-validated `FileDescriptorSet` the code was generated from
//! (`src/gen/descriptors.bin`), so field names, enums, `int64` strings,
//! `bytes` base64, timestamps, wrappers and `oneof`s follow the schema
//! instead of hand-written per-message code.

use std::sync::LazyLock;

use prost::Message;
use prost_reflect::{DescriptorPool, DynamicMessage, MessageDescriptor};

use crate::error::ConnectCode;
use crate::TokulyError;

/// Raw bytes of the `FileDescriptorSet` this SDK was generated from.
///
/// Copied from `sdk/ir/descriptors.bin` by `codegen/generate.py`.
static FILE_DESCRIPTOR_SET: &[u8] = include_bytes!("gen/descriptors.bin");

static POOL: LazyLock<DescriptorPool> = LazyLock::new(|| {
    let fds = prost_types::FileDescriptorSet::decode(FILE_DESCRIPTOR_SET)
        .expect("embedded FileDescriptorSet must decode");
    DescriptorPool::from_file_descriptor_set(fds).expect("descriptor pool must build")
});

/// Returns the message descriptor for a fully-qualified message name.
pub fn message_descriptor(full_name: &str) -> Result<MessageDescriptor, TokulyError> {
    POOL.get_message_by_name(full_name).ok_or_else(|| {
        TokulyError::local(
            ConnectCode::Internal,
            format!("unknown message type in descriptor pool: {full_name}"),
        )
    })
}

/// Number of message types in the embedded descriptor pool.
pub fn message_count() -> usize {
    POOL.all_messages().count()
}

/// Number of services in the embedded descriptor pool.
pub fn service_count() -> usize {
    POOL.services().count()
}

/// Number of methods across all services in the embedded pool.
pub fn method_count() -> usize {
    POOL.services()
        .map(|service| service.methods().count())
        .sum()
}

/// Serializes a typed message to protoJSON (`serde_json::Value`).
///
/// Field names are lowerCamelCase protoJSON names, `int64`/`uint64` become
/// strings, `bytes` become base64, enums become their string names and
/// well-known types (timestamps, wrappers, ...) use their canonical JSON
/// forms, all driven by the message descriptor.
pub fn to_json_value<M: Message>(
    message: &M,
    full_name: &str,
) -> Result<serde_json::Value, TokulyError> {
    let descriptor = message_descriptor(full_name)?;
    let dynamic = DynamicMessage::decode(descriptor, bytes::Bytes::from(message.encode_to_vec()))
        .map_err(|error| {
        TokulyError::local(
            ConnectCode::Internal,
            format!("failed to transcode message: {error}"),
        )
    })?;
    serde_json::to_value(&dynamic).map_err(|error| {
        TokulyError::local(
            ConnectCode::Internal,
            format!("failed to render protoJSON: {error}"),
        )
    })
}

/// Parses protoJSON into a typed message, validating against the schema.
pub fn from_json_value<M: Message + Default>(
    value: serde_json::Value,
    full_name: &str,
) -> Result<M, TokulyError> {
    let descriptor = message_descriptor(full_name)?;
    let dynamic = DynamicMessage::deserialize(descriptor, value).map_err(|error| {
        TokulyError::local(
            ConnectCode::InvalidArgument,
            format!("response does not match {full_name}: {error}"),
        )
    })?;
    M::decode(dynamic.encode_to_vec().as_slice()).map_err(|error| {
        TokulyError::local(
            ConnectCode::Internal,
            format!("failed to decode message: {error}"),
        )
    })
}

/// Encodes a typed request into a Connect unary request body.
pub fn encode_request<M: Message>(
    message: &M,
    full_name: &str,
    binary: bool,
) -> Result<Vec<u8>, TokulyError> {
    if binary {
        Ok(message.encode_to_vec())
    } else {
        let value = to_json_value(message, full_name)?;
        serde_json::to_vec(&value).map_err(|error| {
            TokulyError::local(
                ConnectCode::Internal,
                format!("failed to render protoJSON: {error}"),
            )
        })
    }
}

/// Decodes a typed response from a Connect unary response body.
pub fn decode_response<M: Message + Default>(
    body: &[u8],
    full_name: &str,
    binary: bool,
) -> Result<M, TokulyError> {
    if binary {
        M::decode(body).map_err(|error| {
            TokulyError::local(
                ConnectCode::Internal,
                format!("response does not match {full_name}: {error}"),
            )
        })
    } else {
        let value: serde_json::Value = serde_json::from_slice(body).map_err(|error| {
            TokulyError::local(
                ConnectCode::Internal,
                format!("response is not valid JSON for {full_name}: {error}"),
            )
        })?;
        from_json_value(value, full_name)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::gen;

    #[test]
    fn pool_matches_catalog() {
        assert_eq!(service_count(), crate::gen::catalog::SERVICE_COUNT);
        assert_eq!(method_count(), crate::gen::catalog::METHOD_COUNT);
        // The descriptor pool must at least cover every message in the IR
        // summary; the bound is derived from `sdk/ir/api.json`, not frozen.
        let api_text =
            std::fs::read_to_string(concat!(env!("CARGO_MANIFEST_DIR"), "/../ir/api.json"))
                .expect("api.json must exist");
        let api: serde_json::Value = serde_json::from_str(&api_text).expect("api.json must parse");
        let want_messages = api["summary"]["messageCount"].as_u64().unwrap() as usize;
        assert!(message_count() >= want_messages);
    }

    #[test]
    fn json_round_trip_covers_contract_shapes() {
        let request = gen::tokuly::identity::v1::SignInRequest {
            identifier: "alice".to_owned(),
            password: "secret".to_owned(),
            client: Some(gen::tokuly::identity::v1::ClientInfo {
                platform: gen::tokuly::common::v1::Platform::PlatformAndroid as i32,
                device_name: "Pixel 10".to_owned(),
                app_version: "1.0.0".to_owned(),
                device_id: "device-1".to_owned(),
                locale: "ja-JP".to_owned(),
                time_zone: "Asia/Tokyo".to_owned(),
            }),
            add_account: false,
            ..Default::default()
        };
        let value = to_json_value(&request, "tokuly.identity.v1.SignInRequest").unwrap();
        assert_eq!(value["identifier"], "alice");
        assert_eq!(value["client"]["platform"], "PLATFORM_ANDROID");
        assert_eq!(value["client"]["deviceName"], "Pixel 10");
        let back: gen::tokuly::identity::v1::SignInRequest =
            from_json_value(value, "tokuly.identity.v1.SignInRequest").unwrap();
        assert_eq!(back, request);
    }

    #[test]
    fn json_handles_well_known_types() {
        let request = gen::tokuly::spaces::v1::UpdateSpaceRequest {
            space_id: "space-1".to_owned(),
            title: Some("勉強会".to_owned()),
            tags: vec!["study".to_owned(), "friends".to_owned()],
            set_tags: true,
            audience: Some(3),
            scheduled_at: Some(prost_types::Timestamp {
                seconds: 1796119200,
                nanos: 0,
            }),
            ..Default::default()
        };
        let value = to_json_value(&request, "tokuly.spaces.v1.UpdateSpaceRequest").unwrap();
        assert_eq!(value["spaceId"], "space-1");
        assert_eq!(value["scheduledAt"], "2026-12-01T10:00:00Z");
        assert_eq!(value["tags"], serde_json::json!(["study", "friends"]));
    }

    #[test]
    fn json_rejects_wrong_types() {
        let bad = serde_json::json!({ "muteSeconds": true });
        let result: Result<gen::tokuly::social::v1::UpdateFollowPrefsRequest, _> =
            from_json_value(bad, "tokuly.social.v1.UpdateFollowPrefsRequest");
        assert!(result.is_err());
    }
}
