package tokuly

import (
	"bufio"
	"bytes"
	"context"
	"encoding/binary"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"
	"time"

	"google.golang.org/protobuf/encoding/protojson"
	"google.golang.org/protobuf/proto"
)

// contractCase is one decoded entry of sdk/contract/cases.json.
type contractCase struct {
	ID             string
	Service        string
	Method         string
	Path           string
	ReqBody        map[string]interface{}
	ReqContentType string
	RespStatus     int
	RespHeaders    map[string]string
	RespBody       map[string]interface{}
	RespBodyText   *string
	Stream         *contractStream
}

type contractStream struct {
	Messages []map[string]interface{}
	EndError *wireError
}

type recordedRequest struct {
	Method    string
	Path      string
	Header    http.Header
	Body      map[string]interface{}
	Streaming bool
}

func loadContractCases(t *testing.T) []*contractCase {
	t.Helper()
	path := filepath.Join("..", "contract", "cases.json")
	raw, err := os.ReadFile(path)
	if err != nil {
		t.Skipf("skipping: %s not found: %v", path, err)
		return nil
	}
	var doc struct {
		Cases []struct {
			ID      string `json:"id"`
			Request struct {
				Service     string                 `json:"service"`
				Method      string                 `json:"method"`
				Path        string                 `json:"path"`
				Body        map[string]interface{} `json:"body"`
				ContentType string                 `json:"contentType"`
			} `json:"request"`
			Response struct {
				Status   int                    `json:"status"`
				Headers  map[string]string      `json:"headers"`
				Body     map[string]interface{} `json:"body"`
				BodyText *string                `json:"bodyText"`
				Stream   *struct {
					Messages []map[string]interface{} `json:"messages"`
					End      *struct {
						Error *wireError `json:"error"`
					} `json:"end"`
				} `json:"stream"`
			} `json:"response"`
		} `json:"cases"`
	}
	if err := json.Unmarshal(raw, &doc); err != nil {
		t.Fatalf("invalid cases.json: %v", err)
	}
	out := make([]*contractCase, 0, len(doc.Cases))
	for _, c := range doc.Cases {
		cc := &contractCase{
			ID:             c.ID,
			Service:        c.Request.Service,
			Method:         c.Request.Method,
			Path:           c.Request.Path,
			ReqBody:        c.Request.Body,
			ReqContentType: c.Request.ContentType,
			RespStatus:     c.Response.Status,
			RespHeaders:    c.Response.Headers,
			RespBody:       c.Response.Body,
			RespBodyText:   c.Response.BodyText,
		}
		if c.Response.Stream != nil {
			cc.Stream = &contractStream{Messages: c.Response.Stream.Messages}
			if c.Response.Stream.End != nil {
				cc.Stream.EndError = c.Response.Stream.End.Error
			}
		}
		out = append(out, cc)
	}
	return out
}

// contractMock emulates sdk/contract/mock-server.mjs semantics over HTTP:
// request matching by path plus canonical body equality, canned Connect
// responses, envelope framing for streams, and a request journal.
type contractMock struct {
	t        *testing.T
	cases    []*contractCase
	mu       sync.Mutex
	requests []recordedRequest
}

func newContractMock(t *testing.T) *contractMock {
	t.Helper()
	return &contractMock{t: t, cases: loadContractCases(t)}
}

func (m *contractMock) canonical(t *testing.T, info *MethodInfo, body map[string]interface{}) string {
	t.Helper()
	raw, err := json.Marshal(body)
	if err != nil {
		t.Fatalf("marshal: %v", err)
	}
	out, err := canonicalJSONBody(info, raw)
	if err != nil {
		t.Fatalf("canonicalize %s: %v", info.FullName, err)
	}
	return string(out)
}

// decodeRequestBody turns the wire request into a protoJSON map, honoring
// the request content type (JSON or binary protobuf).
func (m *contractMock) decodeRequestBody(t *testing.T, info *MethodInfo, contentType string, raw []byte) map[string]interface{} {
	t.Helper()
	if strings.Contains(contentType, "proto") && !strings.Contains(contentType, "json") {
		// Binary protobuf request: decode with the RPC input descriptor.
		msg, merr := requestMessage(info)
		if merr != nil {
			t.Fatalf("requestMessage: %v", merr)
		}
		if uerr := proto.Unmarshal(raw, msg); uerr != nil {
			t.Fatalf("proto unmarshal: %v", uerr)
		}
		out, merr2 := protojson.Marshal(msg)
		if merr2 != nil {
			t.Fatalf("protojson marshal: %v", merr2)
		}
		var body map[string]interface{}
		if err := json.Unmarshal(out, &body); err != nil {
			t.Fatalf("json unmarshal: %v", err)
		}
		return body
	}
	var body map[string]interface{}
	if len(bytes.TrimSpace(raw)) == 0 {
		return map[string]interface{}{}
	}
	if err := json.Unmarshal(raw, &body); err != nil {
		t.Fatalf("request is not JSON: %v", err)
	}
	if body == nil {
		body = map[string]interface{}{}
	}
	return body
}

func (m *contractMock) findCase(path string, bodyCanon string, info *MethodInfo) *contractCase {
	for _, c := range m.cases {
		if c.Path != path {
			continue
		}
		if c.RespBodyText != nil {
			return c
		}
		want := m.canonical(m.t, info, c.ReqBody)
		if want == bodyCanon {
			return c
		}
	}
	return nil
}

func (m *contractMock) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	t := m.t
	raw, _ := io.ReadAll(r.Body)
	ct := r.Header.Get("Content-Type")
	streaming := strings.HasPrefix(ct, "application/connect+")

	info, err := lookupMethod(serviceFromPath(r.URL.Path), methodFromPath(r.URL.Path))
	record := recordedRequest{Method: r.Method, Path: r.URL.Path, Header: r.Header.Clone(), Streaming: streaming}
	if err != nil {
		writeConnectError(w, http.StatusNotFound, "not_found", err.Error(), nil)
		return
	}

	bodyMap := m.decodeRequestBody(t, info, ct, raw)
	record.Body = canonMap(t, info, bodyMap)
	m.mu.Lock()
	m.requests = append(m.requests, record)
	m.mu.Unlock()

	found := m.findCase(r.URL.Path, m.canonical(t, info, bodyMap), info)
	if found == nil {
		writeConnectError(w, http.StatusNotFound, "not_found",
			fmt.Sprintf("no contract case for %s/%s", info.Service, info.Method), nil)
		return
	}
	for k, v := range found.RespHeaders {
		w.Header().Set(k, v)
	}
	if found.RespBodyText != nil {
		w.WriteHeader(found.RespStatus)
		_, _ = w.Write([]byte(*found.RespBodyText))
		return
	}
	if found.Stream != nil {
		w.Header().Set("Content-Type", "application/connect+json")
		w.WriteHeader(http.StatusOK)
		flusher, _ := w.(http.Flusher)
		for _, msg := range found.Stream.Messages {
			payload, _ := json.Marshal(msg)
			_, _ = w.Write(encodeEnvelope(0, payload))
			if flusher != nil {
				flusher.Flush()
			}
		}
		var end []byte
		if found.Stream.EndError != nil {
			end, _ = json.Marshal(map[string]interface{}{"error": found.Stream.EndError})
		} else {
			end = []byte("{}")
		}
		_, _ = w.Write(encodeEnvelope(flagEnvelopeEndStream, end))
		return
	}
	if found.RespBody != nil && found.RespBody["code"] != nil {
		if code, ok := found.RespBody["code"].(string); ok && isConnectCode(code) {
			var details []wireDetail
			if d, ok := found.RespBody["details"].([]interface{}); ok {
				for _, item := range d {
					if mm, ok := item.(map[string]interface{}); ok {
						val, _ := json.Marshal(mm["value"])
						details = append(details, wireDetail{Type: stringOf(mm["type"]), Value: val})
					}
				}
			}
			writeConnectError(w, found.RespStatus, code, stringOf(found.RespBody["message"]), details)
			return
		}
	}
	binary := strings.Contains(ct, "proto") && !strings.Contains(ct, "json")
	if binary {
		w.Header().Set("Content-Type", "application/proto")
	} else {
		w.Header().Set("Content-Type", "application/json")
	}
	w.WriteHeader(http.StatusOK)
	if binary {
		// Binary request: answer with binary protobuf, as Connect servers do.
		msg, merr := responseMessage(info)
		if merr != nil {
			t.Fatalf("responseMessage: %v", merr)
		}
		want, _ := json.Marshal(found.RespBody)
		if uerr := protojson.Unmarshal(want, msg); uerr != nil {
			t.Fatalf("protojson unmarshal: %v", uerr)
		}
		bin, merr2 := proto.Marshal(msg)
		if merr2 != nil {
			t.Fatalf("proto marshal: %v", merr2)
		}
		_, _ = w.Write(bin)
		return
	}
	payload, _ := json.Marshal(found.RespBody)
	_, _ = w.Write(payload)
}

func (m *contractMock) lastRequest() recordedRequest {
	m.mu.Lock()
	defer m.mu.Unlock()
	if len(m.requests) == 0 {
		panic("no requests recorded")
	}
	return m.requests[len(m.requests)-1]
}

func writeConnectError(w http.ResponseWriter, status int, code, message string, details []wireDetail) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	body, _ := json.Marshal(map[string]interface{}{
		"code": code, "message": message, "details": details,
	})
	_, _ = w.Write(body)
}

func isConnectCode(code string) bool {
	switch code {
	case CodeCanceled, CodeUnknown, CodeInvalidArgument, CodeDeadlineExceeded,
		CodeNotFound, CodeAlreadyExists, CodePermissionDenied, CodeResourceExhausted,
		CodeFailedPrecondition, CodeOutOfRange, CodeAborted, CodeUnimplemented,
		CodeInternal, CodeUnavailable, CodeDataLoss, CodeUnauthenticated:
		return true
	}
	return false
}

func stringOf(v interface{}) string {
	s, _ := v.(string)
	return s
}

func serviceFromPath(path string) string {
	path = strings.TrimPrefix(path, "/")
	if i := strings.LastIndex(path, "/"); i >= 0 {
		return path[:i]
	}
	return path
}

func methodFromPath(path string) string {
	path = strings.TrimPrefix(path, "/")
	if i := strings.LastIndex(path, "/"); i >= 0 {
		return path[i+1:]
	}
	return ""
}

func canonMap(t *testing.T, info *MethodInfo, body map[string]interface{}) map[string]interface{} {
	t.Helper()
	raw, err := json.Marshal(body)
	if err != nil {
		t.Fatalf("marshal: %v", err)
	}
	canon, err := canonicalJSONBody(info, raw)
	if err != nil {
		t.Fatalf("canonicalize: %v", err)
	}
	var out map[string]interface{}
	if err := json.Unmarshal(canon, &out); err != nil {
		t.Fatalf("unmarshal canonical: %v", err)
	}
	if out == nil {
		out = map[string]interface{}{}
	}
	return out
}

func newTestClient(t *testing.T, url string, mutate func(*Options)) *Client {
	t.Helper()
	opts := Options{BaseURL: url, AccessToken: "contract-token", ClientPlatform: "go-contract-test"}
	if mutate != nil {
		mutate(&opts)
	}
	client, err := NewClient(opts)
	if err != nil {
		t.Fatal(err)
	}
	return client
}

func startMock(t *testing.T) (*contractMock, *httptest.Server) {
	t.Helper()
	mock := newContractMock(t)
	if mock.cases == nil {
		return nil, nil
	}
	server := httptest.NewServer(mock)
	t.Cleanup(server.Close)
	return mock, server
}

func TestAuthCapabilitiesSuccess(t *testing.T) {
	mock, server := startMock(t)
	if mock == nil {
		return
	}
	client := newTestClient(t, server.URL, nil)
	resp, err := client.AuthService().GetAuthCapabilities(context.Background(), map[string]interface{}{})
	if err != nil {
		t.Fatalf("GetAuthCapabilities: %v", err)
	}
	caps, ok := resp["capabilities"].(map[string]interface{})
	if !ok || caps["passkeysAvailable"] != true {
		t.Fatalf("unexpected response: %v", resp)
	}
	rec := mock.lastRequest()
	if rec.Path != "/tokuly.identity.v1.AuthService/GetAuthCapabilities" {
		t.Fatalf("path = %q", rec.Path)
	}
	if got := rec.Header.Get("Authorization"); got != "Bearer contract-token" {
		t.Fatalf("authorization = %q", got)
	}
	if got := rec.Header.Get("Content-Type"); got != "application/json" {
		t.Fatalf("content-type = %q", got)
	}
	if got := rec.Header.Get("Connect-Protocol-Version"); got != "1" {
		t.Fatalf("connect-protocol-version = %q", got)
	}
	if len(rec.Body) != 0 {
		t.Fatalf("request body = %v, want empty", rec.Body)
	}
}

func TestSignInNestedScalars(t *testing.T) {
	mock, server := startMock(t)
	if mock == nil {
		return
	}
	client := newTestClient(t, server.URL, nil)
	resp, err := client.AuthService().SignIn(context.Background(), map[string]interface{}{
		"identifier": "alice",
		"password":   "secret",
		"client": map[string]interface{}{
			"platform":   "PLATFORM_ANDROID",
			"deviceName": "Pixel 10",
			"appVersion": "1.0.0",
			"deviceId":   "device-1",
			"locale":     "ja-JP",
			"timeZone":   "Asia/Tokyo",
		},
		"addAccount": false,
	})
	if err != nil {
		t.Fatalf("SignIn: %v", err)
	}
	if resp["accessToken"] != "access-token" || resp["sessionId"] != "session-1" {
		t.Fatalf("unexpected response: %v", resp)
	}
	rec := mock.lastRequest()
	nested, ok := rec.Body["client"].(map[string]interface{})
	if !ok || nested["platform"] != "PLATFORM_ANDROID" || nested["timeZone"] != "Asia/Tokyo" {
		t.Fatalf("nested body not preserved: %v", rec.Body)
	}
}

func TestUpdateSpaceWellKnownTypes(t *testing.T) {
	mock, server := startMock(t)
	if mock == nil {
		return
	}
	client := newTestClient(t, server.URL, nil)
	_, err := client.SpaceService().UpdateSpace(context.Background(), map[string]interface{}{
		"spaceId":     "space-1",
		"title":       "勉強会",
		"tags":        []interface{}{"study", "friends"},
		"setTags":     true,
		"audience":    "SPACE_AUDIENCE_FRIENDS",
		"scheduledAt": "2026-12-01T10:00:00Z",
	})
	if err != nil {
		t.Fatalf("UpdateSpace: %v", err)
	}
	rec := mock.lastRequest()
	if rec.Body["scheduledAt"] != "2026-12-01T10:00:00Z" {
		t.Fatalf("timestamp not preserved: %v", rec.Body)
	}
	tags, ok := rec.Body["tags"].([]interface{})
	if !ok || len(tags) != 2 || tags[0] != "study" {
		t.Fatalf("repeated not preserved: %v", rec.Body)
	}
}

// The contract uses snake_case-free protoJSON everywhere; also verify that a
// snake_case alias sent by the caller is normalized to lowerCamelCase.
func TestRequestFieldNormalization(t *testing.T) {
	mock, server := startMock(t)
	if mock == nil {
		return
	}
	client := newTestClient(t, server.URL, nil)
	_, err := client.SpaceService().UpdateSpace(context.Background(), map[string]interface{}{
		"space_id":     "space-1",
		"title":        "勉強会",
		"tags":         []interface{}{"study", "friends"},
		"set_tags":     true,
		"audience":     "SPACE_AUDIENCE_FRIENDS",
		"scheduled_at": "2026-12-01T10:00:00Z",
	})
	if err != nil {
		t.Fatalf("UpdateSpace with snake_case: %v", err)
	}
	rec := mock.lastRequest()
	if _, ok := rec.Body["spaceId"]; !ok {
		t.Fatalf("request was not normalized to lowerCamelCase: %v", rec.Body)
	}
}

func TestFollowPrefsInt64(t *testing.T) {
	mock, server := startMock(t)
	if mock == nil {
		return
	}
	client := newTestClient(t, server.URL, nil)
	_, err := client.FollowService().UpdateFollowPrefs(context.Background(), map[string]interface{}{
		"userId":      "user-1",
		"muted":       true,
		"muteSeconds": "3600",
		"notifyLevel": "FOLLOW_NOTIFY_LEVEL_ALL",
	})
	if err != nil {
		t.Fatalf("UpdateFollowPrefs: %v", err)
	}
	rec := mock.lastRequest()
	// int64 must stay a protoJSON string on the wire.
	if rec.Body["muteSeconds"] != "3600" {
		t.Fatalf("int64 not string-encoded: %v", rec.Body)
	}
}

func TestCutOutSubjectBytes(t *testing.T) {
	mock, server := startMock(t)
	if mock == nil {
		return
	}
	client := newTestClient(t, server.URL, nil)
	_, err := client.StampLibraryService().CutOutSubject(context.Background(), map[string]interface{}{
		"image": "AQID",
	})
	if err != nil {
		t.Fatalf("CutOutSubject: %v", err)
	}
	if rec := mock.lastRequest(); rec.Body["image"] != "AQID" {
		t.Fatalf("bytes not base64-preserved: %v", rec.Body)
	}
}

func TestBlockSenderOneof(t *testing.T) {
	mock, server := startMock(t)
	if mock == nil {
		return
	}
	client := newTestClient(t, server.URL, nil)
	_, err := client.QuestionBoxService().BlockSender(context.Background(), map[string]interface{}{
		"questionId": "question-1",
	})
	if err != nil {
		t.Fatalf("BlockSender: %v", err)
	}
	rec := mock.lastRequest()
	set := 0
	for _, k := range []string{"questionId", "promptResponseId", "flameId"} {
		if _, ok := rec.Body[k]; ok {
			set++
		}
	}
	if set != 1 || rec.Body["questionId"] != "question-1" {
		t.Fatalf("oneof not exactly-one: %v", rec.Body)
	}
}

func TestConnectErrorPreserved(t *testing.T) {
	_, server := startMock(t)
	if server == nil {
		return
	}
	client := newTestClient(t, server.URL, nil)
	_, err := client.AuthService().CheckHandle(context.Background(), map[string]interface{}{
		"handle": "rate-limited",
	})
	cerr, ok := err.(*ConnectError)
	if !ok {
		t.Fatalf("error type = %T, want *ConnectError", err)
	}
	if cerr.HTTPStatus != 429 {
		t.Fatalf("status = %d, want 429", cerr.HTTPStatus)
	}
	if cerr.Code != "resource_exhausted" {
		t.Fatalf("code = %q", cerr.Code)
	}
	if cerr.Message != "too many handle checks" {
		t.Fatalf("message = %q", cerr.Message)
	}
	if cerr.Reason != "RATE_LIMITED" {
		t.Fatalf("reason = %q", cerr.Reason)
	}
	if got := cerr.Metadata.Get("x-tokuly-error"); got != "RATE_LIMITED" {
		t.Fatalf("metadata x-tokuly-error = %q", got)
	}
	if len(cerr.Details) != 1 || cerr.Details[0].Type != "google.protobuf.StringValue" {
		t.Fatalf("details = %+v", cerr.Details)
	}
	if cerr.Details[0].String() != "RATE_LIMITED" {
		t.Fatalf("detail value = %q", cerr.Details[0].String())
	}
}

func TestNonJSONGatewayError(t *testing.T) {
	_, server := startMock(t)
	if server == nil {
		return
	}
	client := newTestClient(t, server.URL, nil)
	_, err := client.AuthService().VerifyEmail(context.Background(), map[string]interface{}{
		"token": "gateway-error",
	})
	cerr, ok := err.(*ConnectError)
	if !ok {
		t.Fatalf("error type = %T, want *ConnectError", err)
	}
	if cerr.HTTPStatus != 502 {
		t.Fatalf("status = %d, want 502", cerr.HTTPStatus)
	}
	if cerr.RawBody != "bad gateway" {
		t.Fatalf("raw body = %q", cerr.RawBody)
	}
	if cerr.Code != CodeUnavailable {
		t.Fatalf("inferred code = %q, want unavailable", cerr.Code)
	}
}

func collectStream(t *testing.T, s *Stream) []map[string]interface{} {
	t.Helper()
	var out []map[string]interface{}
	for s.Next() {
		out = append(out, s.Message())
	}
	return out
}

func TestWatchFriendLocationsStream(t *testing.T) {
	mock, server := startMock(t)
	if mock == nil {
		return
	}
	client := newTestClient(t, server.URL, nil)
	stream, err := client.LocationService().WatchFriendLocations(context.Background(), map[string]interface{}{})
	if err != nil {
		t.Fatalf("WatchFriendLocations: %v", err)
	}
	defer stream.Close()
	msgs := collectStream(t, stream)
	if err := stream.Err(); err != nil {
		t.Fatalf("stream err: %v", err)
	}
	if len(msgs) != 2 {
		t.Fatalf("messages = %d, want 2", len(msgs))
	}
	for i, want := range []string{"user-1", "user-2"} {
		loc, ok := msgs[i]["location"].(map[string]interface{})
		if !ok || loc["userId"] != want {
			t.Fatalf("message %d = %v", i, msgs[i])
		}
	}
	rec := mock.lastRequest()
	if !rec.Streaming {
		t.Fatal("request was not sent as streaming")
	}
	if got := rec.Header.Get("Content-Type"); got != "application/connect+json" {
		t.Fatalf("content-type = %q", got)
	}
	if got := rec.Header.Get("Connect-Protocol-Version"); got != "1" {
		t.Fatalf("connect-protocol-version = %q", got)
	}
}

func TestWatchLiveShareStreamError(t *testing.T) {
	_, server := startMock(t)
	if server == nil {
		return
	}
	client := newTestClient(t, server.URL, nil)
	stream, err := client.LocationService().WatchLiveShare(context.Background(), map[string]interface{}{
		"token": "expired-token",
	})
	if err != nil {
		t.Fatalf("WatchLiveShare start: %v", err)
	}
	defer stream.Close()
	for stream.Next() {
		t.Fatalf("unexpected message %v", stream.Message())
	}
	cerr, ok := stream.Err().(*ConnectError)
	if !ok {
		t.Fatalf("stream err type = %T, want *ConnectError", stream.Err())
	}
	if cerr.Code != "permission_denied" {
		t.Fatalf("code = %q", cerr.Code)
	}
	if cerr.Message != "location sharing is disabled" {
		t.Fatalf("message = %q", cerr.Message)
	}
}

// TestStreamingIsIncremental proves the client yields messages as they
// arrive instead of buffering the whole stream: the first message is
// delivered while the server still holds the response open.
func TestStreamingIsIncremental(t *testing.T) {
	release := make(chan struct{})
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/connect+json")
		w.WriteHeader(http.StatusOK)
		flusher, _ := w.(http.Flusher)
		_, _ = w.Write(encodeEnvelope(0, []byte(`{"location":{"userId":"user-1"}}`)))
		if flusher != nil {
			flusher.Flush()
		}
		<-release
		_, _ = w.Write(encodeEnvelope(0, []byte(`{"location":{"userId":"user-2"}}`)))
		_, _ = w.Write(encodeEnvelope(flagEnvelopeEndStream, []byte(`{}`)))
	}))
	defer server.Close()
	defer close(release)

	client := newTestClient(t, server.URL, nil)
	stream, err := client.LocationService().WatchFriendLocations(context.Background(), map[string]interface{}{})
	if err != nil {
		t.Fatal(err)
	}
	defer stream.Close()
	gotFirst := make(chan bool, 1)
	go func() {
		gotFirst <- stream.Next()
	}()
	select {
	case ok := <-gotFirst:
		if !ok {
			t.Fatal("first Next() = false")
		}
		if loc, _ := stream.Message()["location"].(map[string]interface{}); loc["userId"] != "user-1" {
			t.Fatalf("first message = %v", stream.Message())
		}
	case <-time.After(5 * time.Second):
		t.Fatal("first message was not delivered incrementally")
	}
}

// TestEnvelopeWireFormat locks the Connect framing (flags byte + big-endian
// length + payload) against a hand-written vector.
func TestEnvelopeWireFormat(t *testing.T) {
	payload := []byte(`{"location":{"userId":"user-1"}}`)
	frame := encodeEnvelope(0, payload)
	if frame[0] != 0x00 {
		t.Fatalf("data flags = %#x, want 0x00", frame[0])
	}
	if n := binary.BigEndian.Uint32(frame[1:5]); int(n) != len(payload) {
		t.Fatalf("length prefix = %d, want %d", n, len(payload))
	}
	if !bytes.Equal(frame[5:], payload) {
		t.Fatal("payload corrupted by framing")
	}
	end := encodeEnvelope(flagEnvelopeEndStream, []byte(`{}`))
	if end[0] != 0x02 {
		t.Fatalf("end flags = %#x, want 0x02", end[0])
	}

	// A literal wire capture must decode to the same message. The flag and
	// length bytes are written out explicitly to lock the framing format.
	capture := append([]byte{0x00, 0x00, 0x00, 0x00, byte(len(payload))}, payload...)
	flags, out, err := readEnvelope(bufio.NewReader(bytes.NewReader(capture)))
	if err != nil {
		t.Fatal(err)
	}
	if flags != 0x00 || !bytes.Equal(out, payload) {
		t.Fatalf("decoded = %#x %q", flags, out)
	}
}

func TestBinaryUnaryRoundTrip(t *testing.T) {
	mock, server := startMock(t)
	if mock == nil {
		return
	}
	client := newTestClient(t, server.URL, func(o *Options) { o.UseBinaryFormat = true })
	resp, err := client.FollowService().UpdateFollowPrefs(context.Background(), map[string]interface{}{
		"userId":      "user-1",
		"muted":       true,
		"muteSeconds": "3600",
		"notifyLevel": "FOLLOW_NOTIFY_LEVEL_ALL",
	})
	if err != nil {
		t.Fatalf("binary UpdateFollowPrefs: %v", err)
	}
	_ = resp
	rec := mock.lastRequest()
	if got := rec.Header.Get("Content-Type"); got != "application/proto" {
		t.Fatalf("binary content-type = %q", got)
	}
	if rec.Body["muteSeconds"] != "3600" {
		t.Fatalf("binary request mismatch: %v", rec.Body)
	}
}

func TestClientTimeout(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		time.Sleep(300 * time.Millisecond)
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{}`))
	}))
	defer server.Close()
	client := newTestClient(t, server.URL, func(o *Options) { o.Timeout = 50 * time.Millisecond })
	_, err := client.AuthService().GetAuthCapabilities(context.Background(), nil)
	if err == nil {
		t.Fatal("expected timeout error")
	}
	if !isTimeout(err) {
		t.Fatalf("error is not a timeout: %v", err)
	}
}

func TestContextCancel(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		time.Sleep(300 * time.Millisecond)
		_, _ = w.Write([]byte(`{}`))
	}))
	defer server.Close()
	client := newTestClient(t, server.URL, nil)
	ctx, cancel := context.WithCancel(context.Background())
	go func() {
		time.Sleep(50 * time.Millisecond)
		cancel()
	}()
	_, err := client.AuthService().GetAuthCapabilities(ctx, nil)
	if err == nil {
		t.Fatal("expected cancellation error")
	}
}

func TestTokenProviderAndHeaders(t *testing.T) {
	var seenAuth, seenPlatform, seenExtra string
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		seenAuth = r.Header.Get("Authorization")
		seenPlatform = r.Header.Get("x-tokuly-client")
		seenExtra = r.Header.Get("x-extra")
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{}`))
	}))
	defer server.Close()
	client, err := NewClient(Options{
		BaseURL:        server.URL,
		TokenProvider:  func(ctx context.Context) (string, error) { return "dynamic-token", nil },
		ClientPlatform: "go-e2e",
		ExtraHeaders:   map[string]string{"x-extra": "1"},
	})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := client.AuthService().GetAuthCapabilities(context.Background(), nil); err != nil {
		t.Fatal(err)
	}
	if seenAuth != "Bearer dynamic-token" {
		t.Fatalf("authorization = %q", seenAuth)
	}
	if seenPlatform != "go-e2e" {
		t.Fatalf("x-tokuly-client = %q", seenPlatform)
	}
	if seenExtra != "1" {
		t.Fatalf("x-extra = %q", seenExtra)
	}
}

func TestRequestValidation(t *testing.T) {
	if err := ValidateRequest("tokuly.identity.v1.AuthService", "GetAuthCapabilities", []byte(`{}`)); err != nil {
		t.Fatalf("valid request rejected: %v", err)
	}
	if err := ValidateRequest("tokuly.identity.v1.AuthService", "GetAuthCapabilities", []byte(`{"bogus":1}`)); err == nil {
		t.Fatal("unknown field accepted")
	}
	if err := ValidateRequest("tokuly.nope.v1.Nope", "Nope", []byte(`{}`)); err == nil {
		t.Fatal("unknown service accepted")
	}
}

func isTimeout(err error) bool {
	if err == nil {
		return false
	}
	if strings.Contains(err.Error(), "deadline") || strings.Contains(err.Error(), "timeout") {
		return true
	}
	type timeout interface{ Timeout() bool }
	if te, ok := err.(timeout); ok && te.Timeout() {
		return true
	}
	return false
}
