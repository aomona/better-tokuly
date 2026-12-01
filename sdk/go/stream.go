package tokuly

import (
	"bufio"
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"net/http"
)

// Stream is an iterator over a server-streaming RPC response. Messages are
// decoded incrementally as they arrive on the wire; the client never waits
// for (or buffers) the whole stream before yielding the first message.
//
// Typical use:
//
//	stream, err := client.GeoService().WatchFriendLocations(ctx, nil)
//	if err != nil { ... }
//	defer stream.Close()
//	for stream.Next() {
//	    msg := stream.Message()
//	    ...
//	}
//	if err := stream.Err(); err != nil { ... }
//
// Stream is not safe for concurrent use. Either drain it with Next or Close
// it; both release the underlying HTTP connection.
type Stream struct {
	client  *Client
	info    *MethodInfo
	resp    *http.Response
	reader  *bufio.Reader
	cancel  context.CancelFunc
	msg     map[string]interface{}
	header  http.Header
	trailer http.Header
	err     error
	done    bool
	closed  bool
}

func newStream(ctx context.Context, cancel context.CancelFunc, c *Client, info *MethodInfo, resp *http.Response) *Stream {
	return &Stream{
		client:  c,
		info:    info,
		resp:    resp,
		reader:  bufio.NewReader(resp.Body),
		cancel:  cancel,
		header:  resp.Header,
		trailer: http.Header{},
	}
}

// Header returns the RPC response headers.
func (s *Stream) Header() http.Header { return s.header }

// Trailer returns the trailing metadata received in the end-stream frame
// (empty until the stream finishes).
func (s *Stream) Trailer() http.Header { return s.trailer }

// Next advances to the next message, reporting false at the end of the
// stream or on failure. After Next returns true, Message holds the message.
func (s *Stream) Next() bool {
	if s.done || s.closed {
		return false
	}
	for {
		flags, payload, err := readEnvelope(s.reader)
		if err != nil {
			s.finish(err)
			return false
		}
		if flags&flagEnvelopeEndStream != 0 {
			s.finishEndFrame(payload)
			return false
		}
		if flags&flagEnvelopeCompressed != 0 {
			s.finish(&ConnectError{
				Code:    CodeUnimplemented,
				Message: "compressed stream envelopes are not supported",
			})
			return false
		}
		msg, err := s.client.decodeStreamMessage(s.info, payload)
		if err != nil {
			s.finish(err)
			return false
		}
		s.msg = msg
		return true
	}
}

// Message returns the current stream message. It is valid only after Next
// has returned true.
func (s *Stream) Message() map[string]interface{} { return s.msg }

// Err returns nil when the stream ended successfully (an end-stream frame
// without an error), or the failure: a transport error, a decoding error,
// or a *ConnectError carried by the end-stream frame.
func (s *Stream) Err() error {
	if s.err == errStreamEOF {
		return nil
	}
	return s.err
}

// Close aborts the stream and releases the connection. It is idempotent.
func (s *Stream) Close() error {
	if s.closed {
		return nil
	}
	s.closed = true
	s.cancel()
	return s.resp.Body.Close()
}

var errStreamEOF = errors.New("tokuly: end of stream")

func (s *Stream) finish(err error) {
	s.done = true
	if err == nil {
		err = errStreamEOF
	}
	// A clean transport EOF without an end frame still ends the RPC, but
	// without trailer metadata; surface it as-is only when it is a real
	// failure.
	if err == errStreamEOF {
		s.err = errStreamEOF
		s.Close()
		return
	}
	s.err = err
	// Drain trailers if the transport captured any.
	if s.resp != nil && s.resp.Trailer != nil {
		for k, v := range s.resp.Trailer {
			s.trailer[k] = append([]string(nil), v...)
		}
	}
	s.Close()
}

// finishEndFrame handles the terminal Connect envelope: it merges trailer
// metadata and converts an end-stream Error into a *ConnectError that keeps
// the code, message, details, and the x-tokuly-error reason.
func (s *Stream) finishEndFrame(payload []byte) {
	meta, wireErr, err := parseEndStream(payload)
	if err != nil {
		s.finish(err)
		return
	}
	for k, v := range meta {
		s.trailer[k] = append([]string(nil), v...)
	}
	merged := http.Header{}
	for k, v := range s.header {
		merged[k] = append([]string(nil), v...)
	}
	for k, v := range meta {
		merged[k] = append(merged[k], v...)
	}
	if s.resp != nil && s.resp.Trailer != nil {
		for k, v := range s.resp.Trailer {
			merged[k] = append(merged[k], v...)
			s.trailer[k] = append([]string(nil), v...)
		}
	}
	if wireErr != nil && wireErr.Code != "" {
		s.done = true
		s.err = newConnectError(http.StatusOK, wireErr.Code, wireErr.Message, convertDetails(wireErr.Details), merged, "")
		s.Close()
		return
	}
	s.finish(nil)
}

// decodeStreamMessage decodes one streaming data payload into a protoJSON map.
func (c *Client) decodeStreamMessage(info *MethodInfo, payload []byte) (map[string]interface{}, error) {
	if len(bytes.TrimSpace(payload)) == 0 {
		return map[string]interface{}{}, nil
	}
	if c.binary {
		return decodeProtoBody(info, payload)
	}
	var out map[string]interface{}
	if err := json.Unmarshal(payload, &out); err != nil {
		return nil, &ConnectError{
			Code:    CodeUnknown,
			Message: "invalid JSON stream message: " + err.Error(),
			RawBody: string(payload),
		}
	}
	if out == nil {
		out = map[string]interface{}{}
	}
	return out, nil
}
