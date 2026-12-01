package tokuly

import (
	"bufio"
	"bytes"
	"encoding/base64"
	"encoding/binary"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
)

// Envelope flag bits of the Connect streaming protocol.
const (
	flagEnvelopeCompressed = 0x01
	flagEnvelopeEndStream  = 0x02
)

// encodeEnvelope wraps one streaming payload in Connect framing: a flags
// byte, a 4-byte big-endian length, and the payload.
func encodeEnvelope(flags byte, payload []byte) []byte {
	out := make([]byte, 5+len(payload))
	out[0] = flags
	binary.BigEndian.PutUint32(out[1:5], uint32(len(payload)))
	copy(out[5:], payload)
	return out
}

// readEnvelope reads one Connect envelope frame. It returns io.EOF only when
// the stream ends cleanly at a frame boundary.
func readEnvelope(r *bufio.Reader) (byte, []byte, error) {
	hdr := make([]byte, 5)
	n, err := io.ReadFull(r, hdr)
	if err != nil {
		if err == io.EOF && n == 0 {
			return 0, nil, io.EOF
		}
		if err == io.ErrUnexpectedEOF {
			return 0, nil, fmt.Errorf("tokuly: truncated stream envelope: %w", err)
		}
		return 0, nil, err
	}
	length := binary.BigEndian.Uint32(hdr[1:5])
	if length > 32<<20 {
		return 0, nil, fmt.Errorf("tokuly: stream message too large (%d bytes)", length)
	}
	payload := make([]byte, length)
	if _, err := io.ReadFull(r, payload); err != nil {
		return 0, nil, fmt.Errorf("tokuly: truncated stream message: %w", err)
	}
	return hdr[0], payload, nil
}

// wireError mirrors the Connect Error JSON encoding.
type wireError struct {
	Code    string       `json:"code"`
	Message string       `json:"message"`
	Details []wireDetail `json:"details"`
}

type wireDetail struct {
	Type  string          `json:"type"`
	Value json.RawMessage `json:"value"`
	Debug json.RawMessage `json:"debug,omitempty"`
}

// endStreamMessage mirrors the Connect EndStreamResponse JSON encoding:
// trailing metadata plus an optional terminal error.
type endStreamMessage struct {
	Metadata map[string][]string `json:"metadata"`
	Error    *wireError          `json:"error"`
}

// parseUninaryError maps a non-2xx HTTP response to a *ConnectError,
// preserving status, headers, the Connect code/message/details, the
// x-tokuly-error reason, and the raw body for non-JSON responses.
func parseUninaryError(status int, header http.Header, body []byte) *ConnectError {
	trimmed := bytes.TrimSpace(body)
	if len(trimmed) > 0 && (trimmed[0] == '{' || contentTypeIsJSON(header.Get("Content-Type"))) {
		var wire wireError
		if err := json.Unmarshal(trimmed, &wire); err == nil && wire.Code != "" {
			return newConnectError(status, wire.Code, wire.Message, convertDetails(wire.Details), header, "")
		}
	}
	// Non-Connect error (for example a plain-text gateway failure).
	msg := strings.TrimSpace(string(body))
	if msg == "" {
		msg = http.StatusText(status)
	}
	return newConnectError(status, httpStatusToCode(status), msg, nil, header, string(body))
}

func contentTypeIsJSON(ct string) bool {
	ct = strings.ToLower(ct)
	return strings.Contains(ct, "json")
}

// convertDetails keeps every detail entry, decoding the value when it is
// plain JSON and keeping base64 protobuf bytes as a string otherwise.
func convertDetails(in []wireDetail) []ErrorDetail {
	if len(in) == 0 {
		return nil
	}
	out := make([]ErrorDetail, 0, len(in))
	for _, d := range in {
		out = append(out, ErrorDetail{Type: d.Type, Value: decodeDetailValue(d.Value)})
	}
	return out
}

func decodeDetailValue(raw json.RawMessage) interface{} {
	trimmed := bytes.TrimSpace(raw)
	if len(trimmed) == 0 || string(trimmed) == "null" {
		return nil
	}
	if len(trimmed) > 0 && trimmed[0] == '"' {
		var s string
		if err := json.Unmarshal(trimmed, &s); err == nil {
			// Canonical Connect details carry base64 binary protobuf
			// here; surface well-known StringValue contents directly.
			if decoded, ok := tryBase64StringValue(s); ok {
				return decoded
			}
			return s
		}
	}
	var v interface{}
	if err := json.Unmarshal(trimmed, &v); err == nil {
		return v
	}
	return string(trimmed)
}

// tryBase64StringValue decodes base64-encoded google.protobuf.StringValue
// bytes (field 1, wire type 2) to the wrapped string.
func tryBase64StringValue(s string) (string, bool) {
	for _, enc := range []*base64.Encoding{base64.RawStdEncoding, base64.StdEncoding, base64.RawURLEncoding, base64.URLEncoding} {
		raw, err := enc.DecodeString(strings.TrimSpace(s))
		if err != nil || len(raw) < 2 {
			continue
		}
		if raw[0] != 0x0A || int(raw[1]) != len(raw)-2 {
			continue
		}
		return string(raw[2:]), true
	}
	return "", false
}

// parseEndStream decodes an end-stream frame payload. unknown metadata value
// shapes (a single string instead of an array) are tolerated.
func parseEndStream(payload []byte) (http.Header, *wireError, error) {
	trimmed := bytes.TrimSpace(payload)
	if len(trimmed) == 0 {
		return http.Header{}, nil, nil
	}
	var raw struct {
		Metadata map[string]json.RawMessage `json:"metadata"`
		Error    *wireError                 `json:"error"`
	}
	if err := json.Unmarshal(trimmed, &raw); err != nil {
		return nil, nil, fmt.Errorf("tokuly: invalid end-stream frame: %w", err)
	}
	meta := http.Header{}
	for k, v := range raw.Metadata {
		var multi []string
		if err := json.Unmarshal(v, &multi); err == nil {
			for _, s := range multi {
				meta.Add(k, s)
			}
			continue
		}
		var single string
		if err := json.Unmarshal(v, &single); err == nil {
			meta.Add(k, single)
			continue
		}
		meta.Add(k, strings.TrimSpace(string(v)))
	}
	return meta, raw.Error, nil
}
