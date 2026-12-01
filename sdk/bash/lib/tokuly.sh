#!/usr/bin/env bash
# Tokuly Bash SDK — core client library (Tier 3 transport binding).
#
# Usage:
#   source "$SDK_DIR/lib/tokuly.sh"
#   TOKULY_BASE_URL="https://api.tokuly.example" TOKULY_TOKEN="..." \
#     tokuly_call "tokuly.identity.v1.AuthService" "GetAuthCapabilities" '{}'
#
# Requires: bash >= 4, curl, jq. Server-streaming also needs python3
# (standard library only) for Connect envelope decoding.
#
# Wire protocol: Connect JSON over POST {baseUrl}/{Service}/{Method}.
# Unary:            Content-Type: application/json
# Server-streaming: Content-Type: application/connect+json, Connect
#                   length-prefix envelopes decoded incrementally.
#
# This is a Tier 3 SDK: request/response bodies are protoJSON objects
# (field names are lowerCamelCase, int64 is a string, bytes is base64,
# Timestamp is RFC 3339, enums are NAME strings, oneof sets one member).
# There are no statically generated message types in bash.

# Guard against double-sourcing.
[[ -n "${TOKULY_SH_LOADED:-}" ]] && return 0
TOKULY_SH_LOADED=1

TOKULY_SDK_VERSION="0.1.0"
TOKULY_USER_AGENT="tokuly-bash/${TOKULY_SDK_VERSION}"

# --- configuration (environment overrides, see README) -----------------------
: "${TOKULY_BASE_URL:=http://127.0.0.1:8080}"
: "${TOKULY_TOKEN:=}"
: "${TOKULY_TIMEOUT:=30}"
: "${TOKULY_CLIENT_NAME:=tokuly-bash}"
: "${TOKULY_ALLOW_UNKNOWN:=0}"   # 1 = skip catalog validation (forward-compat escape hatch)
: "${TOKULY_CURL_OPTS:=}"

# --- last-call state (preserved Connect error details) -----------------------
TOKULY_LAST_STATUS=""
TOKULY_LAST_ERROR_JSON=""
TOKULY_LAST_CODE=""
TOKULY_LAST_MESSAGE=""
TOKULY_LAST_REASON=""            # x-tokuly-error header value
TOKULY_LAST_RAW_BODY=""
TOKULY_LAST_RESPONSE_HEADERS=""

# Exit codes (documented in README):
#   0  success
#   2  client-side usage / catalog validation error
#   10 transport failure (curl error, timeout, malformed framing)
#   20 Connect error response (unary) — details in $TOKULY_LAST_ERROR_JSON
#   21 non-JSON gateway error — raw body in $TOKULY_LAST_RAW_BODY
#   30 server-streaming end-stream error

_tokuly_lib_dir() {
  local src="${BASH_SOURCE[0]}"
  while [[ -L "$src" ]]; do
    src="$(readlink "$src")"
  done
  ( cd "$(dirname "$src")" && pwd )
}

# Load the generated service catalog (123 services / 1156 RPCs).
if [[ -z "${TOKULY_METHOD_PATH[*]:-}" ]]; then
  # shellcheck source=../generated/services.sh
  source "$(_tokuly_lib_dir)/../generated/services.sh"
fi

# --- catalog helpers ----------------------------------------------------------

# tokuly_list_services — print every fully-qualified service name.
tokuly_list_services() {
  printf '%s\n' "${TOKULY_SERVICES[@]}"
}

# tokuly_list_methods <service> — print method names of one service.
tokuly_list_methods() {
  local service="${1:?usage: tokuly_list_methods <service>}"
  if [[ -z "${TOKULY_SERVICE_METHODS[$service]:-}" ]]; then
    printf 'tokuly: unknown service %s\n' "$service" >&2
    return 2
  fi
  # shellcheck disable=SC2206
  local methods=( ${TOKULY_SERVICE_METHODS[$service]} )
  printf '%s\n' "${methods[@]}"
}

# tokuly_method_info <service> <method> — describe one RPC from the catalog.
tokuly_method_info() {
  local service="${1:?usage: tokuly_method_info <service> <method>}"
  local method="${2:?usage: tokuly_method_info <service> <method>}"
  local key="${service}/${method}"
  if [[ -z "${TOKULY_METHOD_PATH[$key]:-}" ]]; then
    printf 'tokuly: unknown method %s\n' "$key" >&2
    return 2
  fi
  printf 'service=%s\nmethod=%s\npath=%s\nkind=%s\nrequest=%s\nresponse=%s\n' \
    "$service" "$method" \
    "${TOKULY_METHOD_PATH[$key]}" "${TOKULY_METHOD_KIND[$key]}" \
    "${TOKULY_METHOD_REQUEST[$key]}" "${TOKULY_METHOD_RESPONSE[$key]}"
}

# tokuly_method_path <service> <method> — print the Connect path.
tokuly_method_path() {
  local service="${1:?usage: tokuly_method_path <service> <method>}"
  local method="${2:?usage: tokuly_method_path <service> <method>}"
  local key="${service}/${method}"
  if [[ -z "${TOKULY_METHOD_PATH[$key]:-}" ]]; then
    printf 'tokuly: unknown method %s\n' "$key" >&2
    return 2
  fi
  printf '%s\n' "${TOKULY_METHOD_PATH[$key]}"
}

# --- configuration helper -----------------------------------------------------

# tokuly_init [--base-url URL] [--token TOKEN] [--timeout SECS] [--client-name NAME]
#   [--allow-unknown 0|1]
tokuly_init() {
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --base-url)    TOKULY_BASE_URL="${2:?}"; shift 2 ;;
      --token)       TOKULY_TOKEN="${2:?}"; shift 2 ;;
      --timeout)     TOKULY_TIMEOUT="${2:?}"; shift 2 ;;
      --client-name) TOKULY_CLIENT_NAME="${2:?}"; shift 2 ;;
      --allow-unknown) TOKULY_ALLOW_UNKNOWN="${2:?}"; shift 2 ;;
      *) printf 'tokuly_init: unknown option %s\n' "$1" >&2; return 2 ;;
    esac
  done
}

# --- internals ----------------------------------------------------------------

# Read a request body argument: literal JSON, @file, or - (stdin).
_tokuly_read_body() {
  local input="${1:-{\}}"
  if [[ "$input" == "-" ]]; then
    cat
  elif [[ "$input" == @* ]]; then
    cat "${input:1}"
  else
    printf '%s' "$input"
  fi
}

# Validate service/method against the generated catalog unless the
# forward-compat escape hatch is enabled. Echoes the Connect path.
_tokuly_resolve() {
  local service="$1" method="$2" kind_want="${3:-}"
  local key="${service}/${method}"
  if [[ "$TOKULY_ALLOW_UNKNOWN" != "1" ]]; then
    if [[ -z "${TOKULY_METHOD_PATH[$key]:-}" ]]; then
      printf 'tokuly: unknown method %s (set TOKULY_ALLOW_UNKNOWN=1 to bypass catalog validation)\n' "$key" >&2
      return 2
    fi
    if [[ -n "$kind_want" && "${TOKULY_METHOD_KIND[$key]}" != "$kind_want" && "$kind_want" != "any" ]]; then
      # Streaming RPCs must go through tokuly_call_stream and vice versa.
      if [[ "$kind_want" == "unary" && "${TOKULY_METHOD_KIND[$key]}" != "unary" ]]; then
        printf 'tokuly: %s is server-streaming; use tokuly_call_stream\n' "$key" >&2
        return 2
      fi
      if [[ "$kind_want" == "stream" && "${TOKULY_METHOD_KIND[$key]}" == "unary" ]]; then
        printf 'tokuly: %s is unary; use tokuly_call\n' "$key" >&2
        return 2
      fi
    fi
    printf '%s' "${TOKULY_METHOD_PATH[$key]}"
  else
    printf '/%s/%s' "$service" "$method"
  fi
}

# Extract a header value (case-insensitive name) from a curl -D dump file.
# Prints the last occurrence (wins over interim 100-continue / redirect blocks).
_tokuly_header() {
  local file="$1" name="$2"
  awk -v want="$name" '
    tolower($0) ~ "^" tolower(want) ":" {
      value = $0
      sub(/^[^:]*:[ \t]*/, "", value)
      sub(/[ \t\r\n]+$/, "", value)
    }
    END { if (value != "") print value }
  ' "$file"
}

_tokuly_reset_last() {
  TOKULY_LAST_STATUS=""
  TOKULY_LAST_ERROR_JSON=""
  TOKULY_LAST_CODE=""
  TOKULY_LAST_MESSAGE=""
  TOKULY_LAST_REASON=""
  TOKULY_LAST_RAW_BODY=""
  TOKULY_LAST_RESPONSE_HEADERS=""
}

# Build the curl argument list for a Connect JSON request.
# Usage: _tokuly_curl_args <array-name> <content-type>
_tokuly_curl_args() {
  local -n _out="$1"
  local content_type="$2"
  _out=(curl --silent --show-error --http1.1 --max-time "$TOKULY_TIMEOUT"
    --header "Content-Type: ${content_type}"
    --header "Accept: ${content_type}"
    --header "Connect-Protocol-Version: 1"
    --header "User-Agent: ${TOKULY_USER_AGENT}")
  if [[ -n "${TOKULY_CLIENT_NAME:-}" ]]; then
    _out+=(--header "X-Tokuly-Client: ${TOKULY_CLIENT_NAME}")
  fi
  if [[ -n "${TOKULY_TOKEN:-}" ]]; then
    _out+=(--header "Authorization: Bearer ${TOKULY_TOKEN}")
  fi
  # shellcheck disable=SC2206
  if [[ -n "${TOKULY_CURL_OPTS:-}" ]]; then
    _out+=( ${TOKULY_CURL_OPTS} )
  fi
}

# Handle a unary HTTP response held in $body_file/$hdr_file with $http_status.
# Prints the response body on success; on error prints the preserved error
# JSON to stderr, fills TOKULY_LAST_* and returns 20/21.
_tokuly_handle_unary_response() {
  local body_file="$1" hdr_file="$2" http_status="$3"
  TOKULY_LAST_STATUS="$http_status"
  TOKULY_LAST_RESPONSE_HEADERS="$(cat "$hdr_file")"
  TOKULY_LAST_REASON="$(_tokuly_header "$hdr_file" "x-tokuly-error")"

  if [[ "$http_status" -ge 200 && "$http_status" -lt 300 ]]; then
    cat "$body_file"
    return 0
  fi

  local body
  body="$(cat "$body_file")"
  local content_type
  content_type="$(_tokuly_header "$hdr_file" "content-type")"

  if [[ "$content_type" == *"json"* ]] && [[ -n "$body" ]] && printf '%s' "$body" | jq -e . >/dev/null 2>&1; then
    local code message details
    code="$(printf '%s' "$body" | jq -r '.code // empty')"
    message="$(printf '%s' "$body" | jq -r '.message // empty')"
    details="$(printf '%s' "$body" | jq -c '.details // []')"
    TOKULY_LAST_CODE="$code"
    TOKULY_LAST_MESSAGE="$message"
    TOKULY_LAST_ERROR_JSON="$(jq -c -n \
      --argjson status "$http_status" \
      --arg code "$code" --arg message "$message" --argjson details "$details" \
      --arg reason "${TOKULY_LAST_REASON:-}" --arg raw "$body" \
      '{httpStatus: $status, code: $code, message: $message,
        details: $details, reason: $reason, rawBody: $raw}')"
    printf '%s\n' "$TOKULY_LAST_ERROR_JSON" >&2
    return 20
  fi

  TOKULY_LAST_RAW_BODY="$body"
  TOKULY_LAST_ERROR_JSON="$(jq -c -n \
    --argjson status "$http_status" \
    --arg reason "${TOKULY_LAST_REASON:-}" --arg raw "$body" \
    --arg ct "$content_type" \
    '{httpStatus: $status, code: "", message: "", details: [],
      reason: $reason, rawBody: $raw, contentType: $ct}')"
  printf '%s\n' "$TOKULY_LAST_ERROR_JSON" >&2
  return 21
}

# --- public API ---------------------------------------------------------------

# tokuly_call <service> <method> [json-body|@file|-] [response-file]
#
# Perform a unary Connect JSON RPC. Prints the protoJSON response body to
# stdout (or writes it to response-file). Returns 0 on success.
tokuly_call() {
  local service="${1:?usage: tokuly_call <service> <method> [body] [outfile]}"
  local method="${2:?usage: tokuly_call <service> <method> [body] [outfile]}"
  local body_arg="${3:-\{\}}"
  local outfile="${4:-}"
  _tokuly_reset_last

  local path
  path="$(_tokuly_resolve "$service" "$method" "unary")" || return $?
  local url="${TOKULY_BASE_URL%/}${path}"

  local body
  body="$(_tokuly_read_body "$body_arg")" || return 10
  if ! printf '%s' "$body" | jq -e . >/dev/null 2>&1; then
    printf 'tokuly_call: request body is not valid JSON\n' >&2
    return 2
  fi

  local body_file hdr_file http_status curl_status
  body_file="$(mktemp)" || return 10
  hdr_file="$(mktemp)" || { rm -f "$body_file"; return 10; }

  local -a args
  _tokuly_curl_args args "application/json"
  # shellcheck disable=SC2086
  http_status="$("${args[@]}" --request POST --data "$body" \
    --dump-header "$hdr_file" --output "$body_file" \
    --write-out '%{http_code}' "$url" 2>"${body_file}.curlerr")"
  curl_status=$?
  if [[ $curl_status -ne 0 ]]; then
    printf 'tokuly_call: transport failure: %s\n' "$(cat "${body_file}.curlerr")" >&2
    rm -f "$body_file" "$hdr_file" "${body_file}.curlerr"
    return 10
  fi
  rm -f "${body_file}.curlerr"

  local response
  if _tokuly_handle_unary_response "$body_file" "$hdr_file" "$http_status" >"${body_file}.out"; then
    response="$(cat "${body_file}.out")"
    if [[ -n "$outfile" ]]; then
      printf '%s' "$response" >"$outfile"
    else
      printf '%s' "$response"
    fi
    rm -f "$body_file" "$hdr_file" "${body_file}.out"
    return 0
  else
    local status=$?
    rm -f "$body_file" "$hdr_file" "${body_file}.out"
    return $status
  fi
}

# tokuly_call_stream <service> <method> [json-body|@file|-] [callback]
#
# Perform a server-streaming Connect JSON RPC. Each response message is
# printed as one compact JSON object per line on stdout, incrementally as
# frames arrive (never buffered until stream end). If a callback command is
# given, it is invoked once per message with the message JSON on stdin;
# with the special callback "-" messages go to stdout (default).
# A trailer (end-stream) error returns 30 and preserves the error on stderr.
tokuly_call_stream() {
  local service="${1:?usage: tokuly_call_stream <service> <method> [body] [callback]}"
  local method="${2:?usage: tokuly_call_stream <service> <method> [body] [callback]}"
  local body_arg="${3:-\{\}}"
  local callback="${4:--}"
  _tokuly_reset_last

  if ! command -v python3 >/dev/null 2>&1; then
    printf 'tokuly_call_stream: python3 is required for Connect envelope decoding\n' >&2
    return 2
  fi

  local path
  path="$(_tokuly_resolve "$service" "$method" "stream")" || return $?
  local url="${TOKULY_BASE_URL%/}${path}"

  local body
  body="$(_tokuly_read_body "$body_arg")" || return 10
  if ! printf '%s' "$body" | jq -e . >/dev/null 2>&1; then
    printf 'tokuly_call_stream: request body is not valid JSON\n' >&2
    return 2
  fi

  local hdr_file err_file
  hdr_file="$(mktemp)" || return 10
  err_file="$(mktemp)" || { rm -f "$hdr_file"; return 10; }

  local decode_py="$(_tokuly_lib_dir)/tokuly-stream-decode.py"

  local -a args
  _tokuly_curl_args args "application/connect+json"
  # -N disables curl's output buffering so frames stream through.
  local stream_status
  if [[ "$callback" == "-" ]]; then
    # shellcheck disable=SC2086
    "${args[@]}" --no-buffer --request POST --data "$body" \
      --dump-header "$hdr_file" "$url" 2>"$err_file" \
      | python3 "$decode_py" 2>"${err_file}.dec"
    stream_status=${PIPESTATUS[1]}
  else
    # shellcheck disable=SC2086
    "${args[@]}" --no-buffer --request POST --data "$body" \
      --dump-header "$hdr_file" "$url" 2>"$err_file" \
      | python3 "$decode_py" 2>"${err_file}.dec" \
      | while IFS= read -r line; do printf '%s\n' "$line" | eval "$callback"; done
    stream_status=${PIPESTATUS[1]}
  fi

  TOKULY_LAST_RESPONSE_HEADERS="$(cat "$hdr_file" 2>/dev/null)"
  TOKULY_LAST_REASON="$(_tokuly_header "$hdr_file" "x-tokuly-error")"
  local http_status
  http_status="$(awk 'NR==1 {print $2}' "$hdr_file" 2>/dev/null)"

  if [[ "$stream_status" -eq 30 ]]; then
    local err_json
    err_json="$(cat "${err_file}.dec")"
    TOKULY_LAST_CODE="$(printf '%s' "$err_json" | jq -r '.code // empty' 2>/dev/null)"
    TOKULY_LAST_MESSAGE="$(printf '%s' "$err_json" | jq -r '.message // empty' 2>/dev/null)"
    TOKULY_LAST_ERROR_JSON="$(jq -c -n --argjson status "${http_status:-200}" \
      --arg code "$TOKULY_LAST_CODE" --arg message "$TOKULY_LAST_MESSAGE" \
      --arg reason "${TOKULY_LAST_REASON:-}" \
      '{httpStatus: $status, code: $code, message: $message,
        details: [], reason: $reason, streamError: true}')"
    printf '%s\n' "$TOKULY_LAST_ERROR_JSON" >&2
    rm -f "$hdr_file" "$err_file" "${err_file}.dec"
    return 30
  fi
  if [[ "$stream_status" -ne 0 ]]; then
    printf 'tokuly_call_stream: stream failure: %s\n' "$(cat "${err_file}.dec" "${err_file}" 2>/dev/null)" >&2
    rm -f "$hdr_file" "$err_file" "${err_file}.dec"
    return 10
  fi
  TOKULY_LAST_STATUS="${http_status:-200}"
  rm -f "$hdr_file" "$err_file" "${err_file}.dec"
  return 0
}
