// Tokuly C++ SDK — service/RPC descriptor table shape.
//
// The generated catalog (tokuly/generated/catalog.hpp) fills these tables
// from sdk/catalog/rpcs.json, so every service and method is addressable
// without hand-written strings — including the low-level escape hatch
// Client::call_raw().
#pragma once

#include <cstddef>

namespace tokuly {

struct RpcInfo {
  const char* service;        // "tokuly.identity.v1.AuthService"
  const char* method;         // "SignIn"
  const char* camel_method;   // "signIn"
  const char* path;           // "/tokuly.identity.v1.AuthService/SignIn"
  bool server_streaming;
  const char* request_type;   // "tokuly.identity.v1.SignInRequest"
  const char* response_type;  // "tokuly.identity.v1.AuthResponse"
};

struct ServiceInfo {
  const char* service;
  const RpcInfo* methods;
  size_t method_count;
};

}  // namespace tokuly
