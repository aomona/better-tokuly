//! Building the gateway's own frames and classifying frames it forwards.
//!
//! Frames published by the domains arrive already encoded and are forwarded
//! verbatim. The only thing the gateway needs to know about them is whether
//! losing one is acceptable; [`delivery_of`] finds that out by reading a few
//! tag bytes instead of decoding the whole message.
use buffa::{
    Message as _, MessageName as _,
    encoding::{Tag, WireType, decode_varint, skip_field},
};
use bytes::Bytes;
use tokuly_core::time::{now, ts};
use tokuly_proto::{
    geo::GeoEvent,
    realtime::{Error, Pong, ServerFrame, TopicStats, Unsubscribed, Welcome, server_frame::Body},
};

/// What `Welcome.protocol_version` says. Raise it together with
/// `PROTOCOL_VERSION` in `packages/realtime/src/protocol.ts` when clients
/// built for the current version would no longer understand what they are
/// sent: clients that see a higher number ask to be reloaded.
pub(crate) const PROTOCOL_VERSION: u32 = 2;

/// How a frame may be treated on its way to a client.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum Delivery {
    /// Must arrive, in order. A client that cannot keep up is disconnected.
    Reliable,
    /// Superseded by the next one of its kind (a friend's position): travels
    /// as a datagram where possible and the oldest is dropped under pressure.
    Droppable,
}

/// Connect-style error codes used in `Error.code`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum Code {
    InvalidArgument,
    Unauthenticated,
    PermissionDenied,
    FailedPrecondition,
    ResourceExhausted,
    Unavailable,
}

impl Code {
    pub(crate) fn as_str(self) -> &'static str {
        match self {
            Code::InvalidArgument => "invalid_argument",
            Code::Unauthenticated => "unauthenticated",
            Code::PermissionDenied => "permission_denied",
            Code::FailedPrecondition => "failed_precondition",
            Code::ResourceExhausted => "resource_exhausted",
            Code::Unavailable => "unavailable",
        }
    }
}

/// A rejected client frame: the code plus a machine-readable reason that
/// travels as `Error.message` (e.g. `TOKEN_EXPIRED`, `TOPIC_INVALID`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) struct Rejection {
    pub code: Code,
    pub reason: &'static str,
}

impl Rejection {
    pub(crate) const fn new(code: Code, reason: &'static str) -> Self {
        Self { code, reason }
    }
}

fn encode(reply_to: u64, body: Body) -> Bytes {
    let frame = ServerFrame { reply_to, body: Some(body), ..Default::default() };
    Bytes::from(frame.encode_to_vec())
}

pub(crate) fn welcome(reply_to: u64, welcome: Welcome) -> Bytes {
    encode(reply_to, Body::Welcome(Box::new(welcome)))
}

pub(crate) fn pong(reply_to: u64, nonce: u64) -> Bytes {
    encode(reply_to, Body::Pong(Box::new(Pong { nonce, server_time: ts(now()), ..Default::default() })))
}

pub(crate) fn ack(reply_to: u64) -> Bytes {
    encode(reply_to, Body::Ack(Box::default()))
}

pub(crate) fn error(reply_to: u64, rejection: Rejection, fatal: bool) -> Bytes {
    let error = Error {
        code: rejection.code.as_str().to_owned(),
        message: rejection.reason.to_owned(),
        fatal,
        ..Default::default()
    };
    encode(reply_to, Body::Error(Box::new(error)))
}

/// Tells a connection that the server dropped its subscription to `topic`.
pub(crate) fn unsubscribed(topic: &str, reason: &str) -> Bytes {
    let body = Unsubscribed { topic: topic.to_owned(), reason: reason.to_owned(), ..Default::default() };
    let frame =
        ServerFrame { topic: topic.to_owned(), body: Some(Body::Unsubscribed(Box::new(body))), ..Default::default() };
    Bytes::from(frame.encode_to_vec())
}

/// A `TopicStats` push for the subscribers of `topic`. It travels the way
/// the domains' events do: published on the topic's subject and forwarded
/// by every gateway that has subscribers.
pub(crate) fn topic_stats(topic: &str, subscriber_count: i64) -> Bytes {
    let stats = TopicStats { subscriber_count, ..Default::default() };
    let frame =
        ServerFrame { topic: topic.to_owned(), body: Some(Body::TopicStats(Box::new(stats))), ..Default::default() };
    Bytes::from(frame.encode_to_vec())
}

// Field numbers the classifier looks for. `classification_follows_the_schema`
// below fails if the proto files are renumbered without updating these.
const SERVER_FRAME_EVENT: u32 = 9;
const EVENT_TYPE: u32 = 1;
const EVENT_PAYLOAD: u32 = 2;
const GEO_EVENT_LOCATION: u32 = 1;

/// Decides how an encoded `ServerFrame` may be delivered. Only a friend's
/// position (a `GeoEvent` with `location`) is droppable; anything unreadable
/// is treated as reliable so that nothing is ever lost by mistake.
pub(crate) fn delivery_of(frame: &[u8]) -> Delivery {
    match geo_event(frame).and_then(first_field_number) {
        Some(GEO_EVENT_LOCATION) => Delivery::Droppable,
        _ => Delivery::Reliable,
    }
}

/// The encoded `GeoEvent` a `ServerFrame` carries, if that is its event.
fn geo_event(frame: &[u8]) -> Option<&[u8]> {
    let event = len_field(frame, SERVER_FRAME_EVENT)?;
    if len_field(event, EVENT_TYPE)? != GeoEvent::FULL_NAME.as_bytes() {
        return None;
    }
    len_field(event, EVENT_PAYLOAD)
}

/// The first length-delimited field `number` of an encoded message.
fn len_field(mut message: &[u8], number: u32) -> Option<&[u8]> {
    while !message.is_empty() {
        let tag = Tag::decode(&mut message).ok()?;
        if tag.field_number() == number && tag.wire_type() == WireType::LengthDelimited {
            let len = usize::try_from(decode_varint(&mut message).ok()?).ok()?;
            return message.get(..len);
        }
        skip_field(tag, &mut message).ok()?;
    }
    None
}

fn first_field_number(mut message: &[u8]) -> Option<u32> {
    Tag::decode(&mut message).ok().map(|tag| tag.field_number())
}

#[cfg(test)]
mod tests {
    use tokuly_proto::{
        common::LatLng,
        geo::{FriendLocation, geo_event::Event},
        realtime::Event as Envelope,
    };

    use super::*;

    fn frame(reply_to: u64, topic: &str, body: Body) -> Vec<u8> {
        ServerFrame { reply_to, topic: topic.to_owned(), body: Some(body), ..Default::default() }.encode_to_vec()
    }

    /// A frame that carries a domain's event, as `tokuly_core::realtime` publishes it.
    fn event_frame(reply_to: u64, topic: &str, event: &impl tokuly_proto::RealtimeEvent) -> Vec<u8> {
        frame(reply_to, topic, Body::Event(Box::new(Envelope::pack(event))))
    }

    fn location_event() -> GeoEvent {
        let location = FriendLocation {
            user_id: "0190d4f6-6f43-7cc2-9d6b-6f6f6f6f6f6f".into(),
            position: LatLng { lat: 35.6595, lng: 139.7005, ..Default::default() }.into(),
            ..Default::default()
        };
        GeoEvent { event: Some(Event::Location(Box::new(location))), ..Default::default() }
    }

    #[test]
    fn classification_follows_the_schema() {
        let location = event_frame(0, "", &location_event());
        assert_eq!(delivery_of(&location), Delivery::Droppable);
        // Envelope fields in front of the body do not confuse the scanner.
        let on_topic = event_frame(u64::MAX, "share:abc", &location_event());
        assert_eq!(delivery_of(&on_topic), Delivery::Droppable);

        let removed = GeoEvent { event: Some(Event::LocationRemovedUserId("someone".into())), ..Default::default() };
        assert_eq!(delivery_of(&event_frame(0, "", &removed)), Delivery::Reliable);
        assert_eq!(delivery_of(&event_frame(0, "", &GeoEvent::default())), Delivery::Reliable);
        // Another domain's event whose first field happens to have the same number.
        let lookalike = Envelope {
            r#type: "tokuly.chat.v1.ChatEvent".into(),
            payload: location_event().encode_to_vec(),
            ..Default::default()
        };
        assert_eq!(delivery_of(&frame(0, "", Body::Event(Box::new(lookalike)))), Delivery::Reliable);
        assert_eq!(delivery_of(&topic_stats("live:1", 3)), Delivery::Reliable);
    }

    #[test]
    fn garbage_is_treated_as_reliable() {
        assert_eq!(delivery_of(&[]), Delivery::Reliable);
        assert_eq!(delivery_of(&[0xff; 16]), Delivery::Reliable);
        // An event field whose declared length runs past the end of the buffer.
        assert_eq!(delivery_of(&[0x4a, 0x7f, 0x0a]), Delivery::Reliable);
        // Truncated in the middle of a varint.
        assert_eq!(delivery_of(&[0x08, 0x80]), Delivery::Reliable);
    }

    #[test]
    fn replies_echo_the_request_id() {
        let decoded =
            ServerFrame::decode_from_slice(&error(42, Rejection::new(Code::Unauthenticated, "TOKEN_EXPIRED"), true))
                .unwrap();
        assert_eq!(decoded.reply_to, 42);
        let Some(Body::Error(error)) = decoded.body else { panic!("expected an error body") };
        assert_eq!(
            (error.code.as_str(), error.message.as_str(), error.fatal),
            ("unauthenticated", "TOKEN_EXPIRED", true)
        );

        let decoded = ServerFrame::decode_from_slice(&pong(0, 99)).unwrap();
        let Some(Body::Pong(pong)) = decoded.body else { panic!("expected a pong body") };
        assert_eq!(pong.nonce, 99);
        assert!(pong.server_time.is_set());

        assert!(matches!(ServerFrame::decode_from_slice(&ack(5)).unwrap().body, Some(Body::Ack(_))));
    }
}
