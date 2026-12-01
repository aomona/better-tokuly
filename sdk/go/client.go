package tokuly

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"strings"
	"time"
)

// Version is the SDK version sent as the User-Agent product token.
const Version = "0.1.0"

// Connect protocol versions and content types.
const (
	headerProtocolVersion = "connect-protocol-version"
	headerTimeout         = "connect-timeout-ms"
	headerTokulyClient    = "x-tokuly-client"
	headerTokulyError     = "x-tokuly-error"

	mimeJSON        = "application/json"
	mimeProto       = "application/proto"
	mimeConnectJSON = "application/connect+json"
	mimeConnectPoto = "application/connect+proto"
)

// TokenProvider returns the bearer token used for one request. It is called
// before every RPC so callers can rotate or lazily refresh tokens. Returning
// an empty string sends no Authorization header.
type TokenProvider func(ctx context.Context) (string, error)

// Options configures a Client.
type Options struct {
	// BaseURL is the Tokuly API base URL, for example
	// "https://api.tokuly.com". Required.
	BaseURL string
	// AccessToken is a static bearer token. Ignored when TokenProvider set.
	AccessToken string
	// TokenProvider supplies the bearer token per request. It takes
	// precedence over AccessToken.
	TokenProvider TokenProvider
	// HTTPClient is the underlying HTTP client. When nil,
	// http.DefaultClient is used.
	HTTPClient *http.Client
	// Timeout is the default per-RPC timeout. It is sent to the server as
	// connect-timeout-ms and enforced locally via the request context.
	// Zero means no timeout (a per-call context deadline still applies).
	Timeout time.Duration
	// ClientPlatform is sent as the x-tokuly-client header for
	// debugging and routing.
	ClientPlatform string
	// ExtraHeaders are sent on every request.
	ExtraHeaders map[string]string
	// UseBinaryFormat selects Connect binary protobuf framing
	// (application/proto) for unary RPCs and Connect binary envelopes
	// (application/connect+proto) for server-streaming RPCs. The default
	// false uses Connect JSON, which is equivalent on the wire contract
	// and easier to debug.
	UseBinaryFormat bool
}

// Client is a Tokuly API client. Use NewClient to build one, then either the
// generated per-service accessors (for example Client.AuthService) or the
// generic Service escape hatch for any fully-qualified service name.
//
// A Client is safe for concurrent use.
type Client struct {
	baseURL      string
	httpClient   *http.Client
	token        string
	provider     TokenProvider
	timeout      time.Duration
	platform     string
	extraHeaders map[string]string
	binary       bool
}

// NewClient builds a Client from Options. It returns an error when BaseURL is
// empty.
func NewClient(opts Options) (*Client, error) {
	if strings.TrimSpace(opts.BaseURL) == "" {
		return nil, fmt.Errorf("tokuly: BaseURL is required")
	}
	hc := opts.HTTPClient
	if hc == nil {
		hc = http.DefaultClient
	}
	extra := map[string]string{}
	for k, v := range opts.ExtraHeaders {
		extra[k] = v
	}
	return &Client{
		baseURL:      strings.TrimRight(opts.BaseURL, "/"),
		httpClient:   hc,
		token:        opts.AccessToken,
		provider:     opts.TokenProvider,
		timeout:      opts.Timeout,
		platform:     opts.ClientPlatform,
		extraHeaders: extra,
		binary:       opts.UseBinaryFormat,
	}, nil
}

// Service returns a generic client for any fully-qualified service name
// (for example "tokuly.identity.v1.AuthService"). It is the escape hatch
// behind the generated per-service accessors: every RPC of every service in
// the catalog is callable through it without code generation.
func (c *Client) Service(fullName string) *ServiceClient {
	return &ServiceClient{client: c, service: fullName}
}

// ServiceClient performs RPCs against one fully-qualified service.
type ServiceClient struct {
	client  *Client
	service string
}

// ServiceName returns the fully-qualified service name.
func (s *ServiceClient) ServiceName() string { return s.service }

// CallUnary invokes a unary RPC. req holds the protoJSON request object
// (lowerCamelCase field names); a nil req sends an empty message. It returns
// the decoded protoJSON response object.
func (s *ServiceClient) CallUnary(ctx context.Context, method string, req map[string]interface{}) (map[string]interface{}, error) {
	resp, _, err := s.client.callUnary(ctx, s.service, method, req)
	return resp, err
}

// CallUnaryRaw invokes a unary RPC with a raw protoJSON body and returns the
// raw protoJSON response body together with the response headers.
func (s *ServiceClient) CallUnaryRaw(ctx context.Context, method string, reqBody []byte) ([]byte, http.Header, error) {
	info, err := lookupMethod(s.service, method)
	if err != nil {
		return nil, nil, err
	}
	return s.client.doUnary(ctx, info, reqBody)
}

// CallServerStreaming starts a server-streaming RPC and returns the Stream.
// The RPC is issued immediately; messages arrive incrementally via Next.
// A nil req sends an empty message.
func (s *ServiceClient) CallServerStreaming(ctx context.Context, method string, req map[string]interface{}) (*Stream, error) {
	return s.client.callStreaming(ctx, s.service, method, req)
}

// resolveToken returns the bearer token for one request.
func (c *Client) resolveToken(ctx context.Context) (string, error) {
	if c.provider != nil {
		tok, err := c.provider(ctx)
		if err != nil {
			return "", err
		}
		return tok, nil
	}
	return c.token, nil
}

// withTimeout applies the client default timeout to ctx.
func (c *Client) withTimeout(ctx context.Context) (context.Context, context.CancelFunc) {
	if c.timeout > 0 {
		return context.WithTimeout(ctx, c.timeout)
	}
	return ctx, func() {}
}

// newRequest builds the HTTP request for one RPC invocation.
func (c *Client) newRequest(ctx context.Context, path, contentType string, body []byte) (*http.Request, error) {
	var reader io.Reader
	if body != nil {
		reader = bytes.NewReader(body)
	} else {
		reader = bytes.NewReader([]byte("{}"))
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.baseURL+path, reader)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", contentType)
	req.Header.Set("Accept", contentType)
	req.Header.Set(headerProtocolVersion, "1")
	req.Header.Set("User-Agent", "tokuly-go/"+Version)
	if c.timeout > 0 {
		ms := int64(c.timeout / time.Millisecond)
		if ms <= 0 {
			ms = 1
		}
		req.Header.Set(headerTimeout, strconv.FormatInt(ms, 10))
	}
	if c.platform != "" {
		req.Header.Set(headerTokulyClient, c.platform)
	}
	for k, v := range c.extraHeaders {
		req.Header.Set(k, v)
	}
	token, err := c.resolveToken(ctx)
	if err != nil {
		return nil, err
	}
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	return req, nil
}

// marshalRequest validates req against the compiler-validated descriptor and
// returns the canonical wire body: protoJSON (lowerCamelCase) in JSON mode,
// binary protobuf in binary mode.
func (c *Client) marshalRequest(info *MethodInfo, req map[string]interface{}) ([]byte, error) {
	rawJSON := []byte("{}")
	if req != nil {
		var err error
		rawJSON, err = json.Marshal(req)
		if err != nil {
			return nil, fmt.Errorf("tokuly: marshal request for %s: %w", info.FullName, err)
		}
	}
	if c.binary {
		return encodeProtoBody(info, rawJSON)
	}
	return canonicalJSONBody(info, rawJSON)
}

// decodeUnaryResponse decodes a 2xx unary response body into a protoJSON map.
func (c *Client) decodeUnaryResponse(info *MethodInfo, body []byte) (map[string]interface{}, error) {
	if len(bytes.TrimSpace(body)) == 0 {
		return map[string]interface{}{}, nil
	}
	if c.binary {
		return decodeProtoBody(info, body)
	}
	var out map[string]interface{}
	dec := json.NewDecoder(bytes.NewReader(body))
	dec.UseNumber()
	if err := dec.Decode(&out); err != nil {
		return nil, &ConnectError{
			Code:    CodeUnknown,
			Message: fmt.Sprintf("invalid JSON response for %s: %v", info.FullName, err),
			RawBody: string(body),
		}
	}
	if out == nil {
		out = map[string]interface{}{}
	}
	return out, nil
}

// callUnary implements ServiceClient.CallUnary.
func (c *Client) callUnary(ctx context.Context, service, method string, req map[string]interface{}) (map[string]interface{}, http.Header, error) {
	info, err := lookupMethod(service, method)
	if err != nil {
		return nil, nil, err
	}
	if info.Kind != KindUnary {
		return nil, nil, fmt.Errorf("tokuly: %s is %s, use CallServerStreaming", info.FullName, info.Kind)
	}
	body, err := c.marshalRequest(info, req)
	if err != nil {
		return nil, nil, err
	}
	respBody, header, err := c.doUnary(ctx, info, body)
	if err != nil {
		return nil, header, err
	}
	out, err := c.decodeUnaryResponse(info, respBody)
	if err != nil {
		return nil, header, err
	}
	return out, header, nil
}

// doUnary executes one unary HTTP exchange and maps failures to *ConnectError.
func (c *Client) doUnary(ctx context.Context, info *MethodInfo, body []byte) ([]byte, http.Header, error) {
	ctx, cancel := c.withTimeout(ctx)
	defer cancel()
	contentType := mimeJSON
	if c.binary {
		contentType = mimeProto
	}
	req, err := c.newRequest(ctx, info.Path, contentType, body)
	if err != nil {
		return nil, nil, err
	}
	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, nil, err
	}
	defer resp.Body.Close()
	respBody, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, resp.Header, err
	}
	if resp.StatusCode >= 200 && resp.StatusCode < 300 {
		return respBody, resp.Header, nil
	}
	return nil, resp.Header, parseUninaryError(resp.StatusCode, resp.Header, respBody)
}

// callStreaming implements ServiceClient.CallServerStreaming.
func (c *Client) callStreaming(ctx context.Context, service, method string, req map[string]interface{}) (*Stream, error) {
	info, err := lookupMethod(service, method)
	if err != nil {
		return nil, err
	}
	if info.Kind != KindServerStreaming {
		return nil, fmt.Errorf("tokuly: %s is %s, use CallUnary", info.FullName, info.Kind)
	}
	body, err := c.marshalRequest(info, req)
	if err != nil {
		return nil, err
	}
	contentType := mimeConnectJSON
	if c.binary {
		contentType = mimeConnectPoto
	}
	// The stream owns the cancellation when the client has a default
	// timeout; otherwise it is bound to ctx directly.
	streamCtx := ctx
	var cancel context.CancelFunc = func() {}
	if c.timeout > 0 {
		streamCtx, cancel = context.WithTimeout(ctx, c.timeout)
	}
	reqHTTP, err := c.newRequest(streamCtx, info.Path, contentType, body)
	if err != nil {
		cancel()
		return nil, err
	}
	resp, err := c.httpClient.Do(reqHTTP)
	if err != nil {
		cancel()
		return nil, err
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		defer cancel()
		defer resp.Body.Close()
		raw, readErr := io.ReadAll(resp.Body)
		if readErr != nil {
			return nil, readErr
		}
		return nil, parseUninaryError(resp.StatusCode, resp.Header, raw)
	}
	return newStream(streamCtx, cancel, c, info, resp), nil
}
