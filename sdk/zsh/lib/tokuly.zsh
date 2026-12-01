# Tokuly SDK for zsh — core Connect JSON transport client (Tier 3).
#
# Requires: zsh, curl, jq (for pretty-printing/validation; python3 is used
# as a fallback), python3 (for Connect streaming envelope decoding).
#
# Source this file (and the generated catalog) from your shell or script:
#
#   source /path/to/sdk/zsh/lib/tokuly.zsh
#   source /path/to/sdk/zsh/generated/services.zsh
#   export TOKULY_BASE_URL="https://api.tokuly.example"
#   export TOKULY_TOKEN="tok_..."
#   tokuly::call tokuly.identity.v1.AuthService GetAuthCapabilities '{}'
#
# Error model (zsh has no exceptions): every RPC function prints the decoded
# response body on success (exit 0). On failure it prints a one-line message
# to stderr, fills the TOKULY_LAST_* globals, and returns non-zero:
#   1  transport error (curl failure, timeout, invalid JSON body)
#   10 Connect/gateway error with an HTTP status (details in TOKULY_LAST_*)
#   11 Connect streaming end-frame error (TOKULY_LAST_CODE/MESSAGE set)
#
# Last-call introspection globals (also see tokuly::reset_last):
#   TOKULY_LAST_STATUS   HTTP status code of the last call ("" if none)
#   TOKULY_LAST_CODE     Connect error code, e.g. "resource_exhausted"
#   TOKULY_LAST_MESSAGE  Connect error message
#   TOKULY_LAST_DETAILS  raw JSON details array (compact, "[]" when absent)
#   TOKULY_LAST_REASON   value of the x-tokuly-error header ("" when absent)
#   TOKULY_LAST_RAW      raw response body for non-JSON error responses
#   TOKULY_LAST_PATH     Connect path that was requested

emulate -L zsh
setopt no_unset pipe_fail 2>/dev/null || true

# ---------------------------------------------------------------------------
# Configuration. Environment variables are the primary configuration surface;
# tokuly::configure and per-call flags override them for one call.
# ---------------------------------------------------------------------------

: ${TOKULY_BASE_URL:="https://api.tokuly.example"}
: ${TOKULY_TOKEN:=""}
: ${TOKULY_TIMEOUT:=30}
: ${TOKULY_CLIENT:="tokuly-zsh/0.1.0"}
: ${TOKULY_LIB_DIR:="${0:A:h}"}

typeset -g TOKULY_LAST_STATUS=""
typeset -g TOKULY_LAST_CODE=""
typeset -g TOKULY_LAST_MESSAGE=""
typeset -g TOKULY_LAST_DETAILS="[]"
typeset -g TOKULY_LAST_REASON=""
typeset -g TOKULY_LAST_RAW=""
typeset -g TOKULY_LAST_PATH=""

# tokuly::reset_last — clear last-call introspection globals.
tokuly::reset_last() {
  emulate -L zsh
  TOKULY_LAST_STATUS=""
  TOKULY_LAST_CODE=""
  TOKULY_LAST_MESSAGE=""
  TOKULY_LAST_DETAILS="[]"
  TOKULY_LAST_REASON=""
  TOKULY_LAST_RAW=""
  TOKULY_LAST_PATH=""
}

# tokuly::configure [--base-url URL] [--token TOKEN] [--timeout SECS]
#                    [--client NAME]
tokuly::configure() {
  emulate -L zsh
  while (( $# > 0 )); do
    case "$1" in
      --base-url) TOKULY_BASE_URL="$2"; shift 2 ;;
      --token) TOKULY_TOKEN="$2"; shift 2 ;;
      --timeout) TOKULY_TIMEOUT="$2"; shift 2 ;;
      --client) TOKULY_CLIENT="$2"; shift 2 ;;
      --help|-h)
        print "usage: tokuly::configure [--base-url URL] [--token TOKEN] [--timeout SECS] [--client NAME]"
        return 0 ;;
      *) print -u2 "tokuly: tokuly::configure: unknown option: $1"; return 1 ;;
    esac
  done
}

# ---------------------------------------------------------------------------
# Internals
# ---------------------------------------------------------------------------

# _tokuly_frames_py — path to the envelope helper.
_tokuly_frames_py() {
  emulate -L zsh
  print -r -- "${TOKULY_LIB_DIR}/tokuly_frames.py"
}

# _tokuly_json_compact <text> — validate JSON and print compact form.
# Falls back to python3 when jq is unavailable.
_tokuly_json_compact() {
  emulate -L zsh
  if command -v jq >/dev/null 2>&1; then
    print -r -- "$1" | jq -c '.' 2>/dev/null
  else
    print -r -- "$1" | python3 -c 'import json,sys; print(json.dumps(json.load(sys.stdin), separators=(",", ":")))' 2>/dev/null
  fi
}

# _tokuly_header <file> <name> — case-insensitive header lookup.
_tokuly_header() {
  emulate -L zsh
  local file="$1" name="$2" line
  local lname="${(L)name}"
  while IFS= read -r line; do
    line="${line%$'\r'}"
    if [[ "${(L)line}" == "${lname}:"* ]]; then
      print -r -- "${line#*:}" | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//'
      return 0
    fi
  done < "$file"
  return 1
}

# _tokuly_record_error <status> <reason> <body-text> — fill TOKULY_LAST_*
# from a Connect JSON error body (or raw text) and emit the stderr line.
# Returns 10 (or 11 for stream end-frame errors via flag).
_tokuly_record_error() {
  emulate -L zsh
  local http_status="$1" reason="$2" body="$3" is_stream="${4:-0}"
  TOKULY_LAST_STATUS="$http_status"
  TOKULY_LAST_REASON="$reason"
  TOKULY_LAST_RAW=""
  TOKULY_LAST_CODE=""
  TOKULY_LAST_MESSAGE=""
  TOKULY_LAST_DETAILS="[]"
  if [[ -n "$body" ]] && _tokuly_json_compact "$body" >/dev/null 2>&1; then
    local compact
    compact="$(_tokuly_json_compact "$body")"
    if command -v jq >/dev/null 2>&1; then
      TOKULY_LAST_CODE="$(print -r -- "$compact" | jq -r '.code // empty' 2>/dev/null)"
      TOKULY_LAST_MESSAGE="$(print -r -- "$compact" | jq -r '.message // empty' 2>/dev/null)"
      TOKULY_LAST_DETAILS="$(print -r -- "$compact" | jq -c '.details // []' 2>/dev/null)"
    else
      TOKULY_LAST_CODE="$(print -r -- "$compact" | python3 -c 'import json,sys; print(json.load(sys.stdin).get("code",""))' 2>/dev/null)"
      TOKULY_LAST_MESSAGE="$(print -r -- "$compact" | python3 -c 'import json,sys; print(json.load(sys.stdin).get("message",""))' 2>/dev/null)"
      TOKULY_LAST_DETAILS="$(print -r -- "$compact" | python3 -c 'import json,sys; print(json.dumps(json.load(sys.stdin).get("details",[]), separators=(",",":")))' 2>/dev/null)"
    fi
  else
    TOKULY_LAST_RAW="$body"
  fi
  if (( is_stream )); then
    print -u2 -r -- "tokuly: stream error: status=${http_status} code=${TOKULY_LAST_CODE:-<none>} message=${TOKULY_LAST_MESSAGE:-${body}} reason=${reason:-<none>}"
    return 11
  fi
  if [[ -n "$TOKULY_LAST_RAW" ]]; then
    print -u2 -r -- "tokuly: error: http_status=${http_status} raw=${TOKULY_LAST_RAW} reason=${reason:-<none>}"
  else
    print -u2 -r -- "tokuly: error: http_status=${http_status} code=${TOKULY_LAST_CODE:-<none>} message=${TOKULY_LAST_MESSAGE} reason=${reason:-<none>}"
  fi
  return 10
}

# _tokuly_read_body [explicit-body] [remaining...] — resolve the request body:
# explicit first arg (with @file support), else piped stdin, else '{}'.
_tokuly_read_body() {
  emulate -L zsh
  local body=""
  if (( $# >= 1 )) && [[ "$1" != -* ]]; then
    body="$1"
    if [[ "$body" == @* ]]; then
      local f="${body#@}"
      if [[ ! -f "$f" ]]; then
        print -u2 "tokuly: body file not found: $f"
        return 1
      fi
      body="$(<"$f")"
    fi
    print -r -- "$body"
    return 0
  fi
  if [[ ! -t 0 ]]; then
    body="$(cat)"
    if [[ -z "$body" ]]; then
      print -r -- '{}'
    else
      print -r -- "$body"
    fi
    return 0
  fi
  print -r -- '{}'
}

# ---------------------------------------------------------------------------
# Unary RPC
# ---------------------------------------------------------------------------

# tokuly::call <Service> <Method> [json-body] [options]
# Options: [--token T] [--base-url U] [--timeout S] [--header 'K: V']...
#          [--output FILE] [--raw]
# Prints the protoJSON response object (--raw skips pretty-printing).
tokuly::call() {
  emulate -L zsh
  local service="$1" method="$2"
  shift 2 2>/dev/null || { print -u2 "tokuly: usage: tokuly::call <Service> <Method> [json-body] [options]"; return 1 }
  if [[ -z "$service" || -z "$method" ]]; then
    print -u2 "tokuly: usage: tokuly::call <Service> <Method> [json-body] [options]"
    return 1
  fi

  local token="$TOKULY_TOKEN" base_url="$TOKULY_BASE_URL" timeout="$TOKULY_TIMEOUT"
  local output="" raw=0
  local -a extra_headers
  extra_headers=()
  local body=""
  if (( $# > 0 )) && [[ "$1" != -* ]]; then
    body="$1"; shift
    if [[ "$body" == @* ]]; then
      local f="${body#@}"
      [[ -f "$f" ]] || { print -u2 "tokuly: body file not found: $f"; return 1 }
      body="$(<"$f")"
    fi
  elif [[ ! -t 0 ]]; then
    body="$(cat)"
  fi
  [[ -z "$body" ]] && body='{}'

  while (( $# > 0 )); do
    case "$1" in
      --token) token="$2"; shift 2 ;;
      --base-url) base_url="$2"; shift 2 ;;
      --timeout) timeout="$2"; shift 2 ;;
      --header) extra_headers+=("$2"); shift 2 ;;
      --output) output="$2"; shift 2 ;;
      --raw) raw=1; shift ;;
      --help|-h)
        print "usage: tokuly::call <Service> <Method> [json-body] [--token T] [--base-url U] [--timeout S] [--header 'K: V'] [--output FILE] [--raw]"
        return 0 ;;
      *) print -u2 "tokuly: tokuly::call: unknown option: $1"; return 1 ;;
    esac
  done

  # Validate + normalize the protoJSON body (lowerCamelCase names pass through).
  local compact
  compact="$(_tokuly_json_compact "$body")" || {
    print -u2 "tokuly: invalid JSON request body"
    TOKULY_LAST_STATUS=""; TOKULY_LAST_RAW="$body"
    return 1
  }

  # Unknown-service guard from the generated catalog (when loaded).
  if (( ${+TOKULY_RPC_KIND} )) && [[ -z "${TOKULY_RPC_KIND[${service}/${method}]:-}" ]]; then
    print -u2 "tokuly: unknown RPC: ${service}/${method} (not in generated catalog)"
    return 1
  fi

  local rpc_path="/${service}/${method}"
  local url="${base_url%/}${rpc_path}"
  TOKULY_LAST_PATH="$rpc_path"

  local body_file headers_file resp_file
  body_file="$(mktemp)" headers_file="$(mktemp)" resp_file="$(mktemp)"
  print -r -- "$compact" > "$body_file"
  local -a curl_args
  curl_args=(-sS -X POST "$url"
    --max-time "$timeout"
    -o "$resp_file" -D "$headers_file" -w '%{http_code}'
    --header "content-type: application/json"
    --header "accept: application/json"
    --header "connect-protocol-version: 1"
    --header "user-agent: ${TOKULY_CLIENT}"
    --header "x-tokuly-client: ${TOKULY_CLIENT}"
    --data-binary "@${body_file}")
  [[ -n "$token" ]] && curl_args+=(--header "authorization: Bearer ${token}")
  local h
  for h in "${extra_headers[@]}"; do curl_args+=(--header "$h"); done

  local http_code curl_rc=0
  http_code="$(curl "${curl_args[@]}" 2>"${body_file}.err")" || curl_rc=$?
  local curl_err=""
  [[ -f "${body_file}.err" ]] && curl_err="$(<"${body_file}.err")"
  if (( curl_rc != 0 )); then
    print -u2 -r -- "tokuly: transport error: ${curl_err:-curl exit ${curl_rc}}"
    TOKULY_LAST_STATUS=""
    TOKULY_LAST_RAW="$curl_err"
    rm -f "$body_file" "$headers_file" "$resp_file" "${body_file}.err"
    return 1
  fi
  local resp_text=""
  [[ -s "$resp_file" ]] && resp_text="$(<"$resp_file")"
  local reason=""
  reason="$(_tokuly_header "$headers_file" "x-tokuly-error")" || reason=""

  if [[ "$http_code" -ge 200 && "$http_code" -lt 300 ]]; then
    TOKULY_LAST_STATUS="$http_code"
    TOKULY_LAST_REASON="$reason"
    TOKULY_LAST_CODE=""
    TOKULY_LAST_MESSAGE=""
    TOKULY_LAST_DETAILS="[]"
    TOKULY_LAST_RAW=""
    local out_text="$resp_text"
    [[ -z "$out_text" ]] && out_text='{}'
    if (( ! raw )) && command -v jq >/dev/null 2>&1; then
      out_text="$(print -r -- "$out_text" | jq '.' 2>/dev/null || print -r -- "$out_text")"
    fi
    if [[ -n "$output" ]]; then
      print -r -- "$out_text" > "$output"
    else
      print -r -- "$out_text"
    fi
    rm -f "$body_file" "$headers_file" "$resp_file" "${body_file}.err"
    return 0
  fi
  _tokuly_record_error "$http_code" "$reason" "$resp_text" 0
  local rc=$?
  rm -f "$body_file" "$headers_file" "$resp_file" "${body_file}.err"
  return $rc
}

# ---------------------------------------------------------------------------
# Server-streaming RPC (Connect envelope framing, incremental decode)
# ---------------------------------------------------------------------------

# tokuly::call_stream <Service> <Method> [json-body] [options]
# Prints one compact JSON message per line as frames arrive (flushed
# incrementally by the decoder; use `... | while read` or --each to process
# messages without buffering the whole stream).
# Options: same as tokuly::call, plus [--each CMD] to invoke CMD once per
# message with the message JSON on stdin (CMD runs in the current shell via
# eval; return value of the stream is still the RPC status).
tokuly::call_stream() {
  emulate -L zsh
  local service="$1" method="$2"
  shift 2 2>/dev/null || { print -u2 "tokuly: usage: tokuly::call_stream <Service> <Method> [json-body] [options]"; return 1 }
  if [[ -z "$service" || -z "$method" ]]; then
    print -u2 "tokuly: usage: tokuly::call_stream <Service> <Method> [json-body] [options]"
    return 1
  fi

  local token="$TOKULY_TOKEN" base_url="$TOKULY_BASE_URL" timeout="$TOKULY_TIMEOUT"
  local each="" output=""
  local -a extra_headers
  extra_headers=()
  local body=""
  if (( $# > 0 )) && [[ "$1" != -* ]]; then
    body="$1"; shift
    if [[ "$body" == @* ]]; then
      local f="${body#@}"
      [[ -f "$f" ]] || { print -u2 "tokuly: body file not found: $f"; return 1 }
      body="$(<"$f")"
    fi
  elif [[ ! -t 0 ]]; then
    body="$(cat)"
  fi
  [[ -z "$body" ]] && body='{}'

  while (( $# > 0 )); do
    case "$1" in
      --token) token="$2"; shift 2 ;;
      --base-url) base_url="$2"; shift 2 ;;
      --timeout) timeout="$2"; shift 2 ;;
      --header) extra_headers+=("$2"); shift 2 ;;
      --each) each="$2"; shift 2 ;;
      --output) output="$2"; shift 2 ;;
      --help|-h)
        print "usage: tokuly::call_stream <Service> <Method> [json-body] [--token T] [--base-url U] [--timeout S] [--each CMD] [--output FILE]"
        return 0 ;;
      *) print -u2 "tokuly: tokuly::call_stream: unknown option: $1"; return 1 ;;
    esac
  done

  local compact
  compact="$(_tokuly_json_compact "$body")" || {
    print -u2 "tokuly: invalid JSON request body"
    return 1
  }
  if (( ${+TOKULY_RPC_KIND} )) && [[ -z "${TOKULY_RPC_KIND[${service}/${method}]:-}" ]]; then
    print -u2 "tokuly: unknown RPC: ${service}/${method} (not in generated catalog)"
    return 1
  fi

  local rpc_path="/${service}/${method}"
  local url="${base_url%/}${rpc_path}"
  TOKULY_LAST_PATH="$rpc_path"

  local body_file headers_file err_json raw_headers
  body_file="$(mktemp)" headers_file="$(mktemp)" err_json="$(mktemp)"
  raw_headers="$(mktemp)"
  print -r -- "$compact" > "$body_file"
  local -a curl_args
  curl_args=(-sS -X POST "$url"
    --max-time "$timeout"
    -D "$headers_file"
    --header "content-type: application/connect+json"
    --header "accept: application/connect+json"
    --header "connect-protocol-version: 1"
    --header "user-agent: ${TOKULY_CLIENT}"
    --header "x-tokuly-client: ${TOKULY_CLIENT}"
    --data-binary "@${body_file}")
  [[ -n "$token" ]] && curl_args+=(--header "authorization: Bearer ${token}")
  local h
  for h in "${extra_headers[@]}"; do curl_args+=(--header "$h"); done

  # NOTE: curl streams response bytes into the decoder pipe, so data frames
  # are emitted message-by-message; only error metadata is buffered.
  local -a ps
  if [[ -n "$each" ]]; then
    curl "${curl_args[@]}" 2>"$raw_headers.err" \
      | python3 "$(_tokuly_frames_py)" decode --error-out "$err_json" \
      | while IFS= read -r line; do
          print -r -- "$line"
          print -r -- "$line" | eval "$each"
        done
    ps=("${pipestatus[@]}")
  elif [[ -n "$output" ]]; then
    curl "${curl_args[@]}" 2>"$raw_headers.err" \
      | python3 "$(_tokuly_frames_py)" decode --error-out "$err_json" > "$output"
    ps=("${pipestatus[@]}")
  else
    curl "${curl_args[@]}" 2>"$raw_headers.err" \
      | python3 "$(_tokuly_frames_py)" decode --error-out "$err_json"
    ps=("${pipestatus[@]}")
  fi
  local curl_rc="${ps[1]:-0}" decode_rc="${ps[2]:-0}"
  local curl_err=""
  [[ -f "$raw_headers.err" ]] && curl_err="$(<"$raw_headers.err")"

  # Recover the HTTP status from the dumped headers.
  local http_code=""
  http_code="$(grep -a -m1 '^HTTP/' "$headers_file" 2>/dev/null | awk '{print $2}')"
  local reason=""
  reason="$(_tokuly_header "$headers_file" "x-tokuly-error")" || reason=""

  if (( curl_rc != 0 )); then
    print -u2 -r -- "tokuly: transport error: ${curl_err:-curl exit ${curl_rc}}"
    TOKULY_LAST_STATUS="${http_code:-}"
    TOKULY_LAST_RAW="$curl_err"
    rm -f "$body_file" "$headers_file" "$err_json" "$raw_headers" "$raw_headers.err"
    return 1
  fi
  if [[ -n "$http_code" && ( "$http_code" -lt 200 || "$http_code" -ge 300 ) ]]; then
    # Non-2xx on a streaming call: the body is a Connect JSON error (or raw).
    print -u2 -r -- "tokuly: error: http_status=${http_code} reason=${reason:-<none>}"
    TOKULY_LAST_STATUS="$http_code"
    TOKULY_LAST_REASON="$reason"
    rm -f "$body_file" "$headers_file" "$err_json" "$raw_headers" "$raw_headers.err"
    return 10
  fi
  if (( decode_rc == 3 )) || [[ -s "$err_json" ]]; then
    local err_blob
    err_blob="$(<"$err_json")"
    TOKULY_LAST_STATUS="${http_code:-200}"
    TOKULY_LAST_REASON="$reason"
    if command -v jq >/dev/null 2>&1; then
      TOKULY_LAST_CODE="$(print -r -- "$err_blob" | jq -r '.code // empty' 2>/dev/null)"
      TOKULY_LAST_MESSAGE="$(print -r -- "$err_blob" | jq -r '.message // empty' 2>/dev/null)"
    else
      TOKULY_LAST_CODE="$(print -r -- "$err_blob" | python3 -c 'import json,sys; print(json.load(sys.stdin).get("code",""))' 2>/dev/null)"
      TOKULY_LAST_MESSAGE="$(print -r -- "$err_blob" | python3 -c 'import json,sys; print(json.load(sys.stdin).get("message",""))' 2>/dev/null)"
    fi
    TOKULY_LAST_DETAILS="[]"
    TOKULY_LAST_RAW=""
    print -u2 -r -- "tokuly: stream error: status=${TOKULY_LAST_STATUS} code=${TOKULY_LAST_CODE:-<none>} message=${TOKULY_LAST_MESSAGE} reason=${reason:-<none>}"
    rm -f "$body_file" "$headers_file" "$err_json" "$raw_headers" "$raw_headers.err"
    return 11
  fi
  if (( decode_rc != 0 )); then
    print -u2 -r -- "tokuly: stream decode error (decoder exit ${decode_rc})"
    rm -f "$body_file" "$headers_file" "$err_json" "$raw_headers" "$raw_headers.err"
    return 1
  fi
  TOKULY_LAST_STATUS="${http_code:-200}"
  TOKULY_LAST_REASON="$reason"
  TOKULY_LAST_CODE=""
  TOKULY_LAST_MESSAGE=""
  TOKULY_LAST_DETAILS="[]"
  TOKULY_LAST_RAW=""
  rm -f "$body_file" "$headers_file" "$err_json" "$raw_headers" "$raw_headers.err"
  return 0
}

# ---------------------------------------------------------------------------
# Catalog helpers (metadata comes from generated/services.zsh)
# ---------------------------------------------------------------------------

# tokuly::services — list all fully-qualified service names.
tokuly::services() {
  emulate -L zsh
  if (( ! ${+TOKULY_SERVICES} )); then
    print -u2 "tokuly: generated catalog not loaded (source generated/services.zsh)"
    return 1
  fi
  local s
  for s in "${TOKULY_SERVICES[@]}"; do
    print -r -- "$s"
  done | sort
}

# tokuly::methods <Service> — list "Method kind requestType -> responseType".
tokuly::methods() {
  emulate -L zsh
  local service="$1"
  if [[ -z "$service" ]]; then
    print -u2 "tokuly: usage: tokuly::methods <Service>"
    return 1
  fi
  if (( ! ${+TOKULY_RPC_KIND} )); then
    print -u2 "tokuly: generated catalog not loaded (source generated/services.zsh)"
    return 1
  fi
  local key m
  for key in "${(@k)TOKULY_RPC_KIND}"; do
    if [[ "$key" == "${service}/"* ]]; then
      m="${key#*/}"
      print -r -- "${m} ${TOKULY_RPC_KIND[$key]} ${TOKULY_RPC_REQUEST[$key]} -> ${TOKULY_RPC_RESPONSE[$key]}"
    fi
  done | sort
}

# tokuly::version — print SDK version and descriptor hash.
tokuly::version() {
  emulate -L zsh
  print -r -- "tokuly-zsh ${TOKULY_SDK_VERSION:-0.1.0} (descriptor ${TOKULY_DESCRIPTOR_SHA:-unknown})"
}
