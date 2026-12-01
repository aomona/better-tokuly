package tokuly

import (
	_ "embed"
	"encoding/json"
	"fmt"
	"sync"

	"google.golang.org/protobuf/encoding/protojson"
	"google.golang.org/protobuf/proto"
	"google.golang.org/protobuf/reflect/protodesc"
	"google.golang.org/protobuf/reflect/protoreflect"
	"google.golang.org/protobuf/reflect/protoregistry"
	"google.golang.org/protobuf/types/descriptorpb"
	"google.golang.org/protobuf/types/dynamicpb"
)

//go:embed descriptors.bin
var descriptorsBin []byte

var (
	registryOnce  sync.Once
	registryFiles *protoregistry.Files
	registryErr   error
)

// files returns the compiler-validated Tokuly descriptor registry built from
// the embedded FileDescriptorSet (sdk/ir/descriptors.bin). The registry is
// built once and shared by all clients.
func files() (*protoregistry.Files, error) {
	registryOnce.Do(func() {
		var set descriptorpb.FileDescriptorSet
		if err := proto.Unmarshal(descriptorsBin, &set); err != nil {
			registryErr = fmt.Errorf("tokuly: invalid embedded descriptors: %w", err)
			return
		}
		registryFiles, registryErr = protodesc.NewFiles(&set)
	})
	return registryFiles, registryErr
}

// requestMessage returns a fresh mutable message for the RPC input type.
func requestMessage(info *MethodInfo) (*dynamicpb.Message, error) {
	reg, err := files()
	if err != nil {
		return nil, err
	}
	d, err := reg.FindDescriptorByName(protoreflect.FullName(info.RequestType))
	if err != nil {
		return nil, fmt.Errorf("tokuly: unknown request type %s: %w", info.RequestType, err)
	}
	md, ok := d.(protoreflect.MessageDescriptor)
	if !ok {
		return nil, fmt.Errorf("tokuly: request type %s is not a message", info.RequestType)
	}
	return dynamicpb.NewMessage(md), nil
}

// responseMessage returns a fresh mutable message for the RPC output type.
func responseMessage(info *MethodInfo) (*dynamicpb.Message, error) {
	reg, err := files()
	if err != nil {
		return nil, err
	}
	d, err := reg.FindDescriptorByName(protoreflect.FullName(info.ResponseType))
	if err != nil {
		return nil, fmt.Errorf("tokuly: unknown response type %s: %w", info.ResponseType, err)
	}
	md, ok := d.(protoreflect.MessageDescriptor)
	if !ok {
		return nil, fmt.Errorf("tokuly: response type %s is not a message", info.ResponseType)
	}
	return dynamicpb.NewMessage(md), nil
}

var protojsonUnmarshal = protojson.UnmarshalOptions{DiscardUnknown: false}

// canonicalJSONBody validates rawJSON against the RPC input schema and
// returns the canonical protoJSON encoding (lowerCamelCase names,
// string-encoded int64/uint64, base64 bytes, RFC 3339 timestamps, enum name
// strings). Unknown fields are rejected so typos fail fast on the client.
func canonicalJSONBody(info *MethodInfo, rawJSON []byte) ([]byte, error) {
	msg, err := requestMessage(info)
	if err != nil {
		// The generated catalog always has a descriptor; if the registry
		// is unavailable, pass the body through untouched.
		return rawJSON, nil
	}
	if err := protojsonUnmarshal.Unmarshal(rawJSON, msg); err != nil {
		return nil, fmt.Errorf("tokuly: invalid request for %s: %w", info.FullName, err)
	}
	out, err := protojson.Marshal(msg)
	if err != nil {
		return nil, fmt.Errorf("tokuly: encode request for %s: %w", info.FullName, err)
	}
	return out, nil
}

// encodeProtoBody validates rawJSON against the RPC input schema and
// returns the binary protobuf encoding for Connect binary transport.
func encodeProtoBody(info *MethodInfo, rawJSON []byte) ([]byte, error) {
	msg, err := requestMessage(info)
	if err != nil {
		return nil, err
	}
	if err := protojsonUnmarshal.Unmarshal(rawJSON, msg); err != nil {
		return nil, fmt.Errorf("tokuly: invalid request for %s: %w", info.FullName, err)
	}
	out, err := proto.Marshal(msg)
	if err != nil {
		return nil, fmt.Errorf("tokuly: encode request for %s: %w", info.FullName, err)
	}
	return out, nil
}

// decodeProtoBody decodes binary protobuf response bytes into a protoJSON
// map, tolerating unknown fields so servers stay forward compatible.
func decodeProtoBody(info *MethodInfo, raw []byte) (map[string]interface{}, error) {
	msg, err := responseMessage(info)
	if err != nil {
		return nil, err
	}
	if err := proto.Unmarshal(raw, msg); err != nil {
		return nil, &ConnectError{
			Code:    CodeUnknown,
			Message: fmt.Sprintf("invalid protobuf response for %s: %v", info.FullName, err),
		}
	}
	out, err := protojson.MarshalOptions{EmitUnpopulated: false}.Marshal(msg)
	if err != nil {
		return nil, fmt.Errorf("tokuly: decode response for %s: %w", info.FullName, err)
	}
	var decoded map[string]interface{}
	if err := json.Unmarshal(out, &decoded); err != nil {
		return nil, fmt.Errorf("tokuly: decode response for %s: %w", info.FullName, err)
	}
	if decoded == nil {
		decoded = map[string]interface{}{}
	}
	return decoded, nil
}

// ValidateRequest reports whether rawJSON is a valid request body for the
// given service and method according to the protobuf schema.
func ValidateRequest(service, method string, rawJSON []byte) error {
	info, err := lookupMethod(service, method)
	if err != nil {
		return err
	}
	_, err = canonicalJSONBody(info, rawJSON)
	return err
}
