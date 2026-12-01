#!/bin/sh
# Tokuly sh SDK — core library (POSIX sh).
#
# Tier 3 transport SDK: protoJSON over Connect JSON / Connect+JSON using
# curl + jq. No protobuf runtime exists for POSIX shell, so requests and
# responses are protoJSON objects (lowerCamelCase field names, passed
# through untouched). The full service/RPC surface comes from the
# compiler-validated catalog in ../generated/rpcs.sh (generated from
# sdk/catalog/rpcs.json — never by parsing .proto text).
#
# Source from scripts with:
#   . /path/to/sdk/sh/lib/tokuly.sh
#
# Configuration (environment):
#   TOKULY_BASE_URL        e.g. http://127.0.0.1:8080 (required)
#   TOKULY_TOKEN           bearer access token (or TOKULY_ACCESS_TOKEN)
#   TOKULY_TIMEOUT         seconds for curl --max-time (default 30)
#   TOKULY_CLIENT_PLATFORM value of X-Tokuly-Client (default sh-sdk/<version>)
#   TOKULY_EXTRA_HEADERS   newline-separated extra "Name: value" headers
#   TOKULY_LIB_DIR         override for locating lib/ + generated/ dirs
#
# Conventions:
#   tokuly_call   prints the response protoJSON to stdout, exit 0.
#   tokuly_stream prints each streamed message as one compact JSON line,
#                 incrementally as frames arrive (never fully buffered).
#   On error both print one JSON error envelope to stderr and exit non-zero:
#     {"httpStatus":429,"code":"resource_exhausted","message":"...",
#      "details":[...],"reason":"RATE_LIMITED","headers":{...},"rawBody":"..."}
#   reason mirrors the x-tokuly-error header. Non-JSON bodies are kept
#   verbatim in rawBody with null code/message.

# --- version -----------------------------------------------------------------
TOKULY_SH_SDK_VERSION="0.1.0"

# Load the generated RPC catalog (idempotent).
tokuly__load_catalog() {
  if [ -n "${TOKULY_CATALOG_LOADED:-}" ]; then
    return 0
  fi
  _tokuly_dir=${TOKULY_LIB_DIR:-}
  if [ -z "$_tokuly_dir" ]; then
    # Best effort: caller (bin/tokuly) always exports TOKULY_LIB_DIR.
    _tokuly_dir=$(dirname "$0")/../lib
  fi
  # shellcheck disable=SC1091
  . "$_tokuly_dir/../generated/rpcs.sh"
  TOKULY_CATALOG_LOADED=1
  unset _tokuly_dir
}

# --- dependencies ------------------------------------------------------------
tokuly__need() {
  if ! command -v "$1" >/dev/null 2>&1; then
    printf 'tokuly: required command not found: %s\n' "$1" >&2
    return 127
  fi
}

tokuly_check_deps() {
  tokuly__need curl && tokuly__need jq
}

# --- configuration -----------------------------------------------------------
tokuly__trim_slashes() {
  _tokuly_s=$1
  while [ "${_tokuly_s%/}" != "$_tokuly_s" ]; do
    _tokuly_s=${_tokuly_s%/}
  done
  printf '%s' "$_tokuly_s"
}

tokuly__base_url() {
  _tokuly_base=${TOKULY_BASE_URL:-}
  if [ -z "$_tokuly_base" ]; then
    printf 'tokuly: TOKULY_BASE_URL is not set (e.g. export TOKULY_BASE_URL=http://127.0.0.1:8080)\n' >&2
    return 2
  fi
  tokuly__trim_slashes "$_tokuly_base"
  printf '\n'
}

tokuly__token() {
  printf '%s' "${TOKULY_TOKEN:-${TOKULY_ACCESS_TOKEN:-}}"
}

tokuly__timeout() {
  printf '%s' "${TOKULY_TIMEOUT:-30}"
}

tokuly__platform() {
  printf '%s' "${TOKULY_CLIENT_PLATFORM:-sh-sdk/$TOKULY_SH_SDK_VERSION}"
}

tokuly__decoder_path() {
  _tokuly_dir=${TOKULY_LIB_DIR:-$(dirname "$0")/../lib}
  printf '%s/decode_stream.py' "$_tokuly_dir"
}

tokuly_version() {
  tokuly__load_catalog
  printf 'tokuly-sh-sdk %s (catalog %s, descriptor %s)\n' \
    "$TOKULY_SH_SDK_VERSION" "${TOKULY_RPC_CATALOG_VERSION:-?}" "${TOKULY_DESCRIPTOR_SHA256:-?}"
}

# --- request body handling ---------------------------------------------------
# Resolves a body argument to a JSON document on stdout.
# ""      -> {}   (empty protoJSON message)
# "@file" -> contents of file
# "-"     -> stdin
# else    -> the literal string (must be valid JSON)
tokuly__read_body() {
  _tokuly_src=${1:-}
  if [ -z "$_tokuly_src" ]; then
    printf '{}\n'
    return 0
  fi
  case "$_tokuly_src" in
    @*)
      _tokuly_file=${_tokuly_src#@}
      if [ ! -f "$_tokuly_file" ]; then
        printf 'tokuly: body file not found: %s\n' "$_tokuly_file" >&2
        return 2
      fi
      cat "$_tokuly_file"
      ;;
    -)
      cat
      ;;
    *)
      printf '%s' "$_tokuly_src"
      ;;
  esac
}

tokuly__assert_json() {
  if ! printf '%s' "$1" | jq -e . >/dev/null 2>&1; then
    printf 'tokuly: request body is not valid JSON\n' >&2
    return 2
  fi
}

# --- service/method validation (generated catalog) ---------------------------
tokuly__resolve_path() {
  tokuly__load_catalog || return $?
  if ! tokuly__has_service "$1"; then
    printf 'tokuly: unknown service: %s (see: tokuly list-services)\n' "$1" >&2
    return 2
  fi
  if ! _tokuly_path=$(tokuly__rpc_path "$1" "$2" 2>/dev/null); then
    printf 'tokuly: unknown method: %s/%s (see: tokuly list-methods %s)\n' "$1" "$2" "$1" >&2
    return 2
  fi
  printf '%s\n' "$_tokuly_path"
}

tokuly_list_services() {
  tokuly__load_catalog || return $?
  tokuly__service_list
}

tokuly_list_methods() {
  tokuly__load_catalog || return $?
  if [ $# -lt 1 ]; then
    printf 'usage: tokuly_list_methods <Service>\n' >&2
    return 2
  fi
  if ! tokuly__method_list "$1"; then
    printf 'tokuly: unknown service: %s\n' "$1" >&2
    return 2
  fi
}

tokuly_describe() {
  tokuly__load_catalog || return $?
  case $# in
    0)
      printf 'services: %s\nmethods: %s\ndescriptor: %s\n' \
        "$TOKULY_SERVICE_COUNT" "$TOKULY_METHOD_COUNT" "$TOKULY_DESCRIPTOR_SHA256"
      ;;
    1)
      case "$1" in
        */*)
          tokuly_describe "${1%%/*}" "${1#*/}"
          ;;
        *)
          if ! tokuly__has_service "$1"; then
            printf 'tokuly: unknown service: %s\n' "$1" >&2
            return 2
          fi
          printf 'service: %s\nmethods: %s\n' "$1" "$(tokuly__rpc_count_for "$1")"
          tokuly__method_list "$1" | while IFS= read -r _m; do
            printf '  %s  kind=%s  req=%s  res=%s\n' "$_m" \
              "$(tokuly__rpc_kind "$1" "$_m")" \
              "$(tokuly__rpc_request_type "$1" "$_m")" \
              "$(tokuly__rpc_response_type "$1" "$_m")"
          done
          ;;
      esac
      ;;
    *)
      if ! _tokuly_p=$(tokuly__rpc_path "$1" "$2" 2>/dev/null); then
        printf 'tokuly: unknown method: %s/%s\n' "$1" "$2" >&2
        return 2
      fi
      printf 'rpc: %s/%s\npath: %s\nkind: %s\nrequest: %s\nresponse: %s\n' \
        "$1" "$2" "$_tokuly_p" \
        "$(tokuly__rpc_kind "$1" "$2")" \
        "$(tokuly__rpc_request_type "$1" "$2")" \
        "$(tokuly__rpc_response_type "$1" "$2")"
      ;;
  esac
}

# --- header helpers ----------------------------------------------------------
# Numeric HTTP status from a curl -D dump file (0 when unavailable).
tokuly__http_status() {
  _tokuly_code=$(grep -i '^HTTP/' "$1" 2>/dev/null | tail -n 1 | awk '{print $2}' | tr -d '\r')
  case "$_tokuly_code" in
    ''|*[!0-9]*) printf '0\n' ;;
    *) printf '%s\n' "$_tokuly_code" ;;
  esac
  unset _tokuly_code
}

# Case-insensitive single header lookup from a curl -D dump file.
tokuly__header_get() {
  awk -v want="$2" '
    BEGIN { lw = tolower(want) }
    /^\r?$/ { next }
    /^HTTP\// { next }
    {
      line = $0; sub(/\r$/, "", line)
      pos = index(line, ":")
      if (pos > 0 && tolower(substr(line, 1, pos - 1)) == lw) {
        value = substr(line, pos + 1)
        sub(/^[ \t]+/, "", value)
        print value
        exit
      }
    }
  ' "$1" 2>/dev/null
}

# Whole header dump -> JSON object with lower-cased names (for the envelope).
tokuly__headers_json() {
  jq -R -s '
    gsub("\r"; "") |
    split("\n") |
    map(select(test("^[^:]+:"))) |
    map(capture("^(?<k>[^:]+):\\s*(?<v>.*?)\\s*$") | {key: (.k | ascii_downcase), value: .v}) |
    reduce .[] as $p ({}; .[$p.key] =
      (if .[$p.key] == null then $p.value else .[$p.key] + ", " + $p.value end))
  ' "$1" 2>/dev/null || printf '{}\n'
}

# --- error envelope ----------------------------------------------------------
# Builds and prints the error envelope JSON to stderr. Args:
#   $1 header dump file, $2 body file, $3 numeric http status.
# (Uses _tokuly_ee_* names so caller variables are never clobbered.)
tokuly__emit_error() {
  _tokuly_ee_hdr=$1 _tokuly_ee_body_file=$2 _tokuly_ee_status=$3
  _tokuly_ee_reason=$(tokuly__header_get "$_tokuly_ee_hdr" "x-tokuly-error")
  _tokuly_ee_ctype=$(tokuly__header_get "$_tokuly_ee_hdr" "content-type")
  _tokuly_ee_headers=$(tokuly__headers_json "$_tokuly_ee_hdr")
  _tokuly_ee_raw=$(cat "$_tokuly_ee_body_file" 2>/dev/null)
  case "$_tokuly_ee_ctype" in
    *json*)
      _tokuly_ee_envelope=$(printf '%s' "$_tokuly_ee_raw" | jq -c \
        --argjson httpStatus "$_tokuly_ee_status" \
        --arg reason "$_tokuly_ee_reason" \
        --argjson headers "$_tokuly_ee_headers" \
        --arg rawBody "$_tokuly_ee_raw" \
        '{httpStatus: $httpStatus,
          code: (try .code catch null),
          message: (try .message catch null),
          details: (try (.details // []) catch []),
          reason: (if $reason == "" then null else $reason end),
          headers: $headers,
          rawBody: $rawBody}' 2>/dev/null) || _tokuly_ee_envelope=""
      if [ -z "$_tokuly_ee_envelope" ]; then
        _tokuly_ee_envelope=$(jq -c -n \
          --argjson httpStatus "$_tokuly_ee_status" \
          --arg reason "$_tokuly_ee_reason" \
          --argjson headers "$_tokuly_ee_headers" \
          --arg rawBody "$_tokuly_ee_raw" \
          '{httpStatus: $httpStatus, code: null, message: null, details: [],
            reason: (if $reason == "" then null else $reason end),
            headers: $headers, rawBody: $rawBody}')
      fi
      ;;
    *)
      _tokuly_ee_envelope=$(jq -c -n \
        --argjson httpStatus "$_tokuly_ee_status" \
        --arg reason "$_tokuly_ee_reason" \
        --argjson headers "$_tokuly_ee_headers" \
        --arg rawBody "$_tokuly_ee_raw" \
        '{httpStatus: $httpStatus, code: null, message: null, details: [],
          reason: (if $reason == "" then null else $reason end),
          headers: $headers, rawBody: $rawBody}')
      ;;
  esac
  printf '%s\n' "$_tokuly_ee_envelope" >&2
  unset _tokuly_ee_hdr _tokuly_ee_body_file _tokuly_ee_status _tokuly_ee_reason \
    _tokuly_ee_ctype _tokuly_ee_headers _tokuly_ee_raw _tokuly_ee_envelope
  return 1
}

# --- curl with auth headers --------------------------------------------------
# Runs curl with the standard Tokuly header set plus caller-supplied args.
# Usage: tokuly__curl <curl-args...>
tokuly__curl() {
  _tokuly_token=$(tokuly__token)
  if [ -n "$_tokuly_token" ]; then
    set -- -H "Authorization: Bearer $_tokuly_token" "$@"
  fi
  unset _tokuly_token
  set -- -H "X-Tokuly-Client: $(tokuly__platform)" "$@"
  if [ -n "${TOKULY_EXTRA_HEADERS:-}" ]; then
    _tokuly_ifs=$IFS
    IFS='
'
    for _tokuly_h in $TOKULY_EXTRA_HEADERS; do
      case "$_tokuly_h" in
        ?*:?*) set -- -H "$_tokuly_h" "$@" ;;
      esac
      # NOTE: prepend keeps original order irrelevant for headers.
    done
    IFS=$_tokuly_ifs
    unset _tokuly_ifs _tokuly_h
  fi
  curl -sS "$@"
}

# --- unary RPC ---------------------------------------------------------------
# tokuly_call SERVICE METHOD [BODY]
# BODY: JSON literal (default {}), @file, or - (stdin).
# Prints response protoJSON to stdout; error envelope to stderr, exit 1.
tokuly_call() {
  if [ $# -lt 2 ]; then
    printf 'usage: tokuly_call <Service> <Method> [json-body|@file|-]\n' >&2
    return 2
  fi
  tokuly_check_deps || return $?
  tokuly__load_catalog || return $?
  _tokuly_service=$1 _tokuly_method=$2 _tokuly_src=${3:-}
  _tokuly_path=$(tokuly__resolve_path "$_tokuly_service" "$_tokuly_method") || return $?
  _tokuly_base=$(tokuly__base_url) || return $?
  if tokuly__is_streaming "$_tokuly_service" "$_tokuly_method" 2>/dev/null; then
    printf 'tokuly: %s/%s is server-streaming; use tokuly_stream\n' \
      "$_tokuly_service" "$_tokuly_method" >&2
    unset _tokuly_service _tokuly_method _tokuly_src _tokuly_path _tokuly_base
    return 2
  fi
  _tokuly_body=$(tokuly__read_body "$_tokuly_src") || return $?
  tokuly__assert_json "$_tokuly_body" || return $?

  _tokuly_hdr=$(mktemp) _tokuly_out=$(mktemp) _tokuly_curlerr=$(mktemp)
  if ! _tokuly_http=$(tokuly__curl -X POST "$_tokuly_base$_tokuly_path" \
      -H "Content-Type: application/json" \
      -H "Accept: application/json" \
      -H "Connect-Protocol-Version: 1" \
      --data "$_tokuly_body" \
      --max-time "$(tokuly__timeout)" \
      -D "$_tokuly_hdr" -o "$_tokuly_out" -w '%{http_code}' \
      2>"$_tokuly_curlerr"); then
    _tokuly_curlmsg=$(cat "$_tokuly_curlerr" 2>/dev/null)
    printf 'tokuly: transport error: %s\n' "$_tokuly_curlmsg" >&2
    rm -f "$_tokuly_hdr" "$_tokuly_out" "$_tokuly_curlerr"
    unset _tokuly_service _tokuly_method _tokuly_src _tokuly_path _tokuly_base \
      _tokuly_body _tokuly_hdr _tokuly_out _tokuly_curlerr _tokuly_http _tokuly_curlmsg
    return 1
  fi
  rm -f "$_tokuly_curlerr"
  unset _tokuly_curlerr
  case "$_tokuly_http" in
    2*)
      cat "$_tokuly_out"
      _tokuly_st=0
      ;;
    *)
      tokuly__emit_error "$_tokuly_hdr" "$_tokuly_out" "$_tokuly_http"
      _tokuly_st=$?
      ;;
  esac
  rm -f "$_tokuly_hdr" "$_tokuly_out"
  unset _tokuly_service _tokuly_method _tokuly_src _tokuly_path _tokuly_base \
    _tokuly_body _tokuly_hdr _tokuly_out _tokuly_http _tokuly_st
  return "${_tokuly_st:-1}"
}

# --- server-streaming RPC ----------------------------------------------------
# tokuly_stream SERVICE METHOD [BODY]
# Prints each message as one compact JSON line, incrementally.
# A Connect end-frame error prints an envelope to stderr and exits 1.
tokuly_stream() {
  if [ $# -lt 2 ]; then
    printf 'usage: tokuly_stream <Service> <Method> [json-body|@file|-]\n' >&2
    return 2
  fi
  tokuly_check_deps || return $?
  tokuly__need python3 || return $?
  tokuly__load_catalog || return $?
  _tokuly_service=$1 _tokuly_method=$2 _tokuly_src=${3:-}
  _tokuly_path=$(tokuly__resolve_path "$_tokuly_service" "$_tokuly_method") || return $?
  _tokuly_base=$(tokuly__base_url) || return $?
  if ! tokuly__is_streaming "$_tokuly_service" "$_tokuly_method" 2>/dev/null; then
    printf 'tokuly: %s/%s is unary; use tokuly_call\n' \
      "$_tokuly_service" "$_tokuly_method" >&2
    unset _tokuly_service _tokuly_method _tokuly_src _tokuly_path _tokuly_base
    return 2
  fi
  _tokuly_body=$(tokuly__read_body "$_tokuly_src") || return $?
  tokuly__assert_json "$_tokuly_body" || return $?
  _tokuly_decoder=$(tokuly__decoder_path)
  if [ ! -f "$_tokuly_decoder" ]; then
    printf 'tokuly: stream decoder not found: %s\n' "$_tokuly_decoder" >&2
    return 2
  fi

  _tokuly_hdr=$(mktemp)
  # Body flows straight into the decoder, which emits each data frame
  # incrementally (no full buffering before first output).
  tokuly__curl -N -X POST "$_tokuly_base$_tokuly_path" \
      -H "Content-Type: application/connect+json" \
      -H "Accept: application/connect+json" \
      -H "Connect-Protocol-Version: 1" \
      --data "$_tokuly_body" \
      --max-time "$(tokuly__timeout)" \
      -D "$_tokuly_hdr" \
    | python3 "$_tokuly_decoder" "$_tokuly_hdr"
  _tokuly_st=$?
  rm -f "$_tokuly_hdr"
  unset _tokuly_service _tokuly_method _tokuly_src _tokuly_path _tokuly_base \
    _tokuly_body _tokuly_decoder _tokuly_hdr
  _tokuly_out_st=$_tokuly_st
  unset _tokuly_st
  return "$_tokuly_out_st"
}
