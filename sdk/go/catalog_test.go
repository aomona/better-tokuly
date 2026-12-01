package tokuly

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"os"
	"path/filepath"
	"reflect"
	"sort"
	"strings"
	"testing"
)

// repoCatalog loads sdk/catalog/rpcs.json from the checkout. Contract and
// catalog tests run against the shared checkout; when the file is absent
// (for example the module is vendored standalone) the tests skip.
func repoCatalog(t *testing.T) (map[string]interface{}, bool) {
	t.Helper()
	path := filepath.Join("..", "catalog", "rpcs.json")
	raw, err := os.ReadFile(path)
	if err != nil {
		t.Skipf("skipping: %s not found: %v", path, err)
		return nil, false
	}
	var doc map[string]interface{}
	if err := json.Unmarshal(raw, &doc); err != nil {
		t.Fatalf("invalid rpcs.json: %v", err)
	}
	return doc, true
}

func accessorFor(short, domain string, counts map[string]int) string {
	if counts[short] > 1 {
		return strings.ToUpper(domain[:1]) + domain[1:] + short
	}
	return short
}

func TestCatalogCoverage(t *testing.T) {
	doc, ok := repoCatalog(t)
	if !ok {
		return
	}
	services, _ := doc["services"].([]interface{})
	wantServices := int(doc["serviceCount"].(float64))
	wantMethods := int(doc["methodCount"].(float64))

	if len(Services) != wantServices {
		t.Fatalf("generated services = %d, catalog says %d", len(Services), wantServices)
	}
	gotMethods := 0
	for _, s := range Services {
		gotMethods += len(s.Methods)
	}
	if gotMethods != wantMethods {
		t.Fatalf("generated methods = %d, catalog says %d", gotMethods, wantMethods)
	}
	if ServiceCount != wantServices || MethodCount != wantMethods {
		t.Fatalf("count consts drifted: %d/%d", ServiceCount, MethodCount)
	}

	// The embedded descriptors must match the catalog revision.
	rawDesc, err := os.ReadFile("descriptors.bin")
	if err != nil {
		t.Fatalf("embedded descriptors.bin missing: %v", err)
	}
	sum := sha256.Sum256(rawDesc)
	if got := hex.EncodeToString(sum[:]); got != DescriptorSHA256 {
		t.Fatalf("descriptors.bin sha %s != generated %s", got, DescriptorSHA256)
	}
	if sha, _ := doc["descriptorSha256"].(string); sha != DescriptorSHA256 {
		t.Fatalf("catalog sha %s != generated %s", sha, DescriptorSHA256)
	}

	// Every catalog entry must resolve through lookupMethod with the same
	// path, kind, and message types.
	counts := map[string]int{}
	for _, s := range services {
		svc := s.(map[string]interface{})
		short := svc["name"].(string)
		counts[short[strings.LastIndex(short, ".")+1:]]++
	}
	kinds := map[string]int{}
	client, err := NewClient(Options{BaseURL: "http://127.0.0.1:1"})
	if err != nil {
		t.Fatal(err)
	}
	cv := reflect.ValueOf(client)
	checkedAccessors := 0
	for _, s := range services {
		svc := s.(map[string]interface{})
		full := svc["name"].(string)
		short := full[strings.LastIndex(full, ".")+1:]
		domain, _ := svc["domain"].(string)
		accessor := accessorFor(short, domain, counts)

		info, ok := ServicesByName[full]
		if !ok {
			t.Fatalf("service %s missing from ServicesByName", full)
		}
		if info.Domain != domain {
			t.Fatalf("service %s domain = %q, want %q", full, info.Domain, domain)
		}

		// The generated accessor must exist on *Client.
		acc := cv.MethodByName(accessor)
		if !acc.IsValid() {
			t.Fatalf("service %s: accessor %s missing on *Client", full, accessor)
		}
		svcVal := acc.Call(nil)[0]
		checkedAccessors++

		methods, _ := svc["methods"].([]interface{})
		for _, m := range methods {
			entry := m.(map[string]interface{})
			name := entry["name"].(string)
			got, err := lookupMethod(full, name)
			if err != nil {
				t.Fatalf("lookupMethod(%s, %s): %v", full, name, err)
			}
			for _, key := range []string{"path", "kind", "requestType", "responseType"} {
				if want, _ := entry[key].(string); want != methodField(got, key) {
					t.Fatalf("%s/%s %s = %q, want %q", full, name, key, methodField(got, key), want)
				}
			}
			kinds[got.Kind]++

			// The generated per-RPC method must exist with the right shape:
			// unary methods return (map, error), streaming return (*Stream, error).
			rm := svcVal.MethodByName(name)
			if !rm.IsValid() {
				t.Fatalf("service %s: method %s missing on %T", full, name, svcVal.Interface())
			}
			rt := rm.Type()
			if rt.NumIn() != 2 || rt.NumOut() != 2 {
				t.Fatalf("service %s method %s has wrong signature", full, name)
			}
			if got.Kind == KindUnary {
				if rt.Out(0).String() != "map[string]interface {}" {
					t.Fatalf("service %s method %s: unary must return map, got %s", full, name, rt.Out(0))
				}
			} else if got.ServerStreaming {
				if rt.Out(0).String() != "*tokuly.Stream" {
					t.Fatalf("service %s method %s: streaming must return *Stream, got %s", full, name, rt.Out(0))
				}
			}
		}
	}
	if checkedAccessors != wantServices {
		t.Fatalf("checked %d accessors, want %d", checkedAccessors, wantServices)
	}
	t.Logf("coverage: %d services, %d methods, kinds=%v", wantServices, wantMethods, kinds)
	if kinds[KindServerStreaming] != 4 {
		t.Fatalf("server_streaming methods = %d, want 4", kinds[KindServerStreaming])
	}
	if kinds[KindUnary]+kinds[KindServerStreaming] != wantMethods {
		t.Fatalf("unexpected kinds present: %v", kinds)
	}

	// Spot-check sort order and a known entry.
	names := make([]string, 0, len(Services))
	for _, s := range Services {
		names = append(names, s.FullName)
	}
	if !sort.StringsAreSorted(names) {
		t.Fatal("Services is not sorted by full name")
	}
	auth, err := lookupMethod("tokuly.identity.v1.AuthService", "GetAuthCapabilities")
	if err != nil {
		t.Fatal(err)
	}
	if auth.Path != "/tokuly.identity.v1.AuthService/GetAuthCapabilities" {
		t.Fatalf("unexpected auth path %q", auth.Path)
	}
	if _, err := lookupMethod("tokuly.nope.v1.Nope", "Nope"); err == nil {
		t.Fatal("expected error for unknown service")
	}
	if _, err := lookupMethod("tokuly.identity.v1.AuthService", "Nope"); err == nil {
		t.Fatal("expected error for unknown method")
	}
}

func methodField(m *MethodInfo, key string) string {
	switch key {
	case "path":
		return m.Path
	case "kind":
		return m.Kind
	case "requestType":
		return m.RequestType
	case "responseType":
		return m.ResponseType
	}
	return ""
}
