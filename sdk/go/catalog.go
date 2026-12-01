package tokuly

import "fmt"

// RPC kinds recorded in the catalog. The Tokuly API currently uses unary
// and server_streaming only; client/bidi streaming kinds are recognized so
// that future RPCs fail with a clear error instead of misbehaving.
const (
	KindUnary           = "unary"
	KindServerStreaming = "server_streaming"
	KindClientStreaming = "client_streaming"
	KindBidiStreaming   = "bidi_streaming"
)

// MethodInfo describes one RPC: its Connect path, streaming kind, and the
// fully-qualified protobuf input/output message names.
type MethodInfo struct {
	Service         string
	Method          string
	FullName        string
	Path            string
	Kind            string
	ClientStreaming bool
	ServerStreaming bool
	RequestType     string
	ResponseType    string
}

// ServiceInfo describes one Tokuly service and its RPC methods.
type ServiceInfo struct {
	FullName  string
	ShortName string
	Domain    string
	Version   string
	Methods   []*MethodInfo
}

// ServicesByName indexes the generated Services table by fully-qualified
// service name. It is populated by the generated init function.
var ServicesByName = map[string]*ServiceInfo{}

// methodsByFullName indexes methods by "service/Method".
var methodsByFullName = map[string]*MethodInfo{}

// lookupMethod resolves a service and method name to its catalog entry.
func lookupMethod(service, method string) (*MethodInfo, error) {
	if m, ok := methodsByFullName[service+"/"+method]; ok {
		return m, nil
	}
	if _, ok := ServicesByName[service]; !ok {
		return nil, &ConnectError{
			Code:    CodeUnimplemented,
			Message: fmt.Sprintf("unknown service %s", service),
		}
	}
	return nil, &ConnectError{
		Code:    CodeUnimplemented,
		Message: fmt.Sprintf("unknown method %s/%s", service, method),
	}
}
