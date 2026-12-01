//! Connect streaming envelope framing.
//!
//! Server-streaming responses use `application/connect+proto` or
//! `application/connect+json`. The body is a sequence of envelopes:
//!
//! ```text
//! flag (1 byte) | length (4 bytes, big-endian) | payload (length bytes)
//! ```
//!
//! Flag `0x00` carries a serialized message, flag `0x02` carries the
//! end-of-stream JSON object (`{"metadata": {...}}` on success or
//! `{"metadata": {...}, "error": {"code": ..., "message": ...,
//! "details": [...]}}` on failure). Envelopes are decoded incrementally as
//! bytes arrive; a complete message is never buffered before streaming it.

use crate::error::ConnectCode;
use crate::TokulyError;

pub const ENVELOPE_HEADER_LEN: usize = 5;
pub const FLAG_DATA: u8 = 0x00;
pub const FLAG_END: u8 = 0x02;

/// A decoded envelope frame.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Frame {
    /// A serialized response message.
    Data(Vec<u8>),
    /// End-of-stream payload (JSON object as raw bytes).
    End(Vec<u8>),
}

/// Incremental envelope parser over a byte stream.
#[derive(Debug, Default)]
pub struct EnvelopeDecoder {
    buffer: Vec<u8>,
}

impl EnvelopeDecoder {
    pub fn new() -> Self {
        Self::default()
    }

    /// Pushes newly arrived bytes, returning every complete frame.
    pub fn push(&mut self, chunk: &[u8]) -> Result<Vec<Frame>, TokulyError> {
        self.buffer.extend_from_slice(chunk);
        let mut frames = Vec::new();
        loop {
            if self.buffer.len() < ENVELOPE_HEADER_LEN {
                break;
            }
            let flag = self.buffer[0];
            let length = u32::from_be_bytes([
                self.buffer[1],
                self.buffer[2],
                self.buffer[3],
                self.buffer[4],
            ]) as usize;
            if self.buffer.len() < ENVELOPE_HEADER_LEN + length {
                break;
            }
            let payload = self.buffer[ENVELOPE_HEADER_LEN..ENVELOPE_HEADER_LEN + length].to_vec();
            self.buffer.drain(..ENVELOPE_HEADER_LEN + length);
            match flag {
                FLAG_DATA => frames.push(Frame::Data(payload)),
                FLAG_END => frames.push(Frame::End(payload)),
                other => {
                    return Err(TokulyError::local(
                        ConnectCode::Internal,
                        format!("unknown Connect envelope flag: {other:#04x}"),
                    ));
                }
            }
        }
        Ok(frames)
    }

    /// Reports leftover bytes after the stream ended.
    pub fn finish(self) -> Result<(), TokulyError> {
        if self.buffer.is_empty() {
            Ok(())
        } else {
            Err(TokulyError::local(
                ConnectCode::Internal,
                format!(
                    "{} trailing byte(s) after Connect end frame",
                    self.buffer.len()
                ),
            ))
        }
    }
}

/// Encodes a single data envelope (used for streaming request bodies).
pub fn encode_data(payload: &[u8]) -> Vec<u8> {
    let mut out = Vec::with_capacity(ENVELOPE_HEADER_LEN + payload.len());
    out.push(FLAG_DATA);
    out.extend_from_slice(&(payload.len() as u32).to_be_bytes());
    out.extend_from_slice(payload);
    out
}

/// Encodes an end-stream envelope (used by tests and mock servers).
pub fn encode_end(payload: &[u8]) -> Vec<u8> {
    let mut out = Vec::with_capacity(ENVELOPE_HEADER_LEN + payload.len());
    out.push(FLAG_END);
    out.extend_from_slice(&(payload.len() as u32).to_be_bytes());
    out.extend_from_slice(payload);
    out
}

/// Parsed end-stream object.
#[derive(Debug, Clone, Default)]
pub struct EndFrame {
    pub metadata: Vec<(String, String)>,
    pub error: Option<EndFrameError>,
}

/// Structured error carried by an end-stream frame.
#[derive(Debug, Clone)]
pub struct EndFrameError {
    pub code: String,
    pub message: String,
    pub details: Vec<crate::error::ErrorDetail>,
}

/// Parses an end-stream JSON payload.
pub fn parse_end_frame(payload: &[u8]) -> Result<EndFrame, TokulyError> {
    let value: serde_json::Value = serde_json::from_slice(payload).map_err(|error| {
        TokulyError::local(
            ConnectCode::Internal,
            format!("invalid Connect end frame: {error}"),
        )
    })?;
    let metadata = value
        .get("metadata")
        .and_then(|metadata| metadata.as_object())
        .map(|object| {
            object
                .iter()
                .flat_map(|(name, values)| {
                    let texts = match values {
                        serde_json::Value::Array(items) => items
                            .iter()
                            .filter_map(|item| item.as_str().map(str::to_owned))
                            .collect(),
                        other => other
                            .as_str()
                            .map(|text| vec![text.to_owned()])
                            .unwrap_or_default(),
                    };
                    texts
                        .into_iter()
                        .map(move |text| (name.to_lowercase(), text))
                })
                .collect()
        })
        .unwrap_or_default();
    let error = value.get("error").map(|entry| {
        let code = entry
            .get("code")
            .and_then(|code| code.as_str())
            .unwrap_or("unknown");
        let message = entry
            .get("message")
            .and_then(|message| message.as_str())
            .unwrap_or("");
        let details = entry
            .get("details")
            .and_then(|details| details.as_array())
            .map(|details| {
                details
                    .iter()
                    .map(|detail| crate::error::ErrorDetail {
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
        EndFrameError {
            code: code.to_owned(),
            message: message.to_owned(),
            details,
        }
    });
    Ok(EndFrame { metadata, error })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn decodes_frames_split_across_chunks() {
        let mut decoder = EnvelopeDecoder::new();
        let first = encode_data(b"hello");
        let second = encode_data(b"world");
        let end = encode_end(b"{}");
        let mut stream = Vec::new();
        stream.extend_from_slice(&first);
        stream.extend_from_slice(&second);
        stream.extend_from_slice(&end);

        let mut frames = Vec::new();
        for chunk in stream.chunks(3) {
            frames.extend(decoder.push(chunk).unwrap());
        }
        decoder.finish().unwrap();
        assert_eq!(
            frames,
            vec![
                Frame::Data(b"hello".to_vec()),
                Frame::Data(b"world".to_vec()),
                Frame::End(b"{}".to_vec()),
            ]
        );
    }

    #[test]
    fn rejects_unknown_flags_and_trailing_bytes() {
        let mut decoder = EnvelopeDecoder::new();
        let mut bad = vec![0x7f];
        bad.extend_from_slice(&2u32.to_be_bytes());
        bad.extend_from_slice(b"ab");
        assert!(decoder.push(&bad).is_err());

        let mut decoder = EnvelopeDecoder::new();
        decoder.push(&encode_data(b"a")).unwrap();
        decoder.push(b"leftover").unwrap();
        assert!(decoder.finish().is_err());
    }

    #[test]
    fn parses_end_frame_error() {
        let frame = parse_end_frame(
            br#"{"metadata": {}, "error": {"code": "permission_denied", "message": "nope", "details": []}}"#,
        )
        .unwrap();
        let error = frame.error.unwrap();
        assert_eq!(error.code, "permission_denied");
        assert_eq!(error.message, "nope");
    }
}
