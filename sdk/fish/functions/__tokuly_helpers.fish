# Tokuly fish SDK — shared transport helpers (internal).
# These __tokuly_* helpers are not public API.

# __tokuly_lib_dir: directory containing lib/envelope.py for this checkout.
function __tokuly_lib_dir --description 'Internal: locate SDK lib directory'
    if set -q __tokuly_root; and test -n "$__tokuly_root"
        echo "$__tokuly_root/lib"
        return 0
    end
    # Best effort relative to this file.
    set -l self (status filename)
    if test -n "$self"
        echo (dirname (dirname $self))"/lib"
        return 0
    end
    echo 'lib'
end

# __tokuly_header_value FILE NAME: case-insensitive response header lookup.
function __tokuly_header_value --description 'Internal: read a response header' --argument-names file name
    python3 -c 'import sys
path, want = sys.argv[1], sys.argv[2].lower()
try:
    fh = open(path, encoding="utf-8", errors="replace")
except FileNotFoundError:
    pass
else:
    with fh:
        for line in fh:
            line = line.rstrip("\r\n")
            if ":" in line:
                key, _, value = line.partition(":")
                if key.strip().lower() == want:
                    print(value.strip())
                    break
' "$file" "$name"
end

# __tokuly_print_error BODY_FILE STATUS HDR_FILE [RAW_FILE]
# Prints a machine-readable TOKULY_ERROR line to stderr and sets globals:
#   tokuly_last_status / tokuly_last_code / tokuly_last_message /
#   tokuly_last_reason / tokuly_last_raw
function __tokuly_print_error --description 'Internal: format a Connect/HTTP error'
    set -l body_file $argv[1]
    set -l status_code $argv[2]
    set -l hdr_file $argv[3]

    set -g tokuly_last_status $status_code
    set -g tokuly_last_code ''
    set -g tokuly_last_message ''
    set -g tokuly_last_reason ''
    set -g tokuly_last_raw ''

    set -l reason (__tokuly_header_value $hdr_file 'x-tokuly-error')
    if test -n "$reason"
        set -g tokuly_last_reason $reason
    end

    set -l parsed (python3 -c 'import json, sys
try:
    fh = open(sys.argv[1], encoding="utf-8")
except FileNotFoundError:
    print("\n\n")
else:
    with fh:
        try:
            body = json.load(fh)
        except Exception:
            print("\n\n")
        else:
            if isinstance(body, dict):
                print(body.get("code", ""))
                print(body.get("message", ""))
                details = body.get("details", [])
                print(json.dumps(details, ensure_ascii=False) if details else "")
            else:
                print("\n\n")
' "$body_file")
    # fish command substitution splits on newlines; re-join carefully.
    set -l code $parsed[1]
    set -l message ''
    if test (count $parsed) -ge 2
        set message $parsed[2]
    end
    if test -n "$code"
        set -g tokuly_last_code $code
    end
    if test -n "$message"
        set -g tokuly_last_message $message
    end

    # Non-JSON body: keep the raw text (gateway errors).
    if test -z "$code"; and test -z "$message"
        if test -f "$body_file"
            set -g tokuly_last_raw (cat $body_file)
        end
    end

    if test -n "$tokuly_last_raw"
        echo "TOKULY_ERROR status=$tokuly_last_status raw=$tokuly_last_raw" >&2
    else
        echo "TOKULY_ERROR status=$tokuly_last_status code=$tokuly_last_code message=$tokuly_last_message reason=$tokuly_last_reason" >&2
    end
    return 1
end
