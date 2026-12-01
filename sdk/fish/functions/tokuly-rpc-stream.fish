# Tokuly fish SDK — generic server-streaming Connect RPC.
#
# Usage:
#   tokuly-rpc-stream SERVICE METHOD [--body JSON] [--body-file FILE]
#       [--base-url URL] [--token TOKEN] [--timeout SECS] [--platform NAME]
#
# Uses Connect streaming JSON (application/connect+json) and decodes the
# 5-byte envelope incrementally via lib/envelope.py: each response message is
# printed to stdout as one compact JSON line as it arrives (not buffered
# until the stream ends). An end-frame carrying {"error": {...}} is reported
# as TOKULY_ERROR on stderr with exit status 1, preserving code/message.
#
# Example:
#   tokuly-geo-v1-location-service-watch-friend-locations --body '{}' \
#       | while read -l msg; echo "got: $msg"; end

function tokuly-rpc-stream --description 'Call a server-streaming Tokuly Connect RPC'
    if test (count $argv) -lt 2
        echo 'usage: tokuly-rpc-stream SERVICE METHOD [--body JSON] [--body-file FILE] [--base-url URL] [--token TOKEN] [--timeout SECS] [--platform NAME]' >&2
        return 2
    end
    set -l service $argv[1]
    set -l method $argv[2]
    set -e argv[1..2]

    set -l body ''
    set -l body_file ''
    set -l base_url ''
    set -l token ''
    set -l timeout ''
    set -l platform ''
    set -l i 1
    while test $i -le (count $argv)
        switch $argv[$i]
            case --body
                set i (math $i + 1)
                test $i -le (count $argv); or begin; echo 'tokuly-rpc-stream: --body needs a value' >&2; return 2; end
                set body $argv[$i]
            case --body-file
                set i (math $i + 1)
                test $i -le (count $argv); or begin; echo 'tokuly-rpc-stream: --body-file needs a value' >&2; return 2; end
                set body_file $argv[$i]
            case --base-url
                set i (math $i + 1)
                set base_url $argv[$i]
            case --token
                set i (math $i + 1)
                set token $argv[$i]
            case --timeout
                set i (math $i + 1)
                set timeout $argv[$i]
            case --platform
                set i (math $i + 1)
                set platform $argv[$i]
            case -h --help
                echo 'usage: tokuly-rpc-stream SERVICE METHOD [--body JSON] [--body-file FILE] [--base-url URL] [--token TOKEN] [--timeout SECS] [--platform NAME]' >&2
                return 0
            case '*'
                echo "tokuly-rpc-stream: unknown flag $argv[$i]" >&2
                return 2
        end
        set i (math $i + 1)
    end

    if test -z "$base_url"; set base_url $tokuly_base_url; end
    if test -z "$token"; and set -q tokuly_token; set token $tokuly_token; end
    if test -z "$timeout"; set timeout $tokuly_timeout; end
    if test -z "$platform"; set platform $tokuly_client_platform; end
    if test -z "$timeout"; set timeout 30; end
    if test -z "$base_url"
        echo 'tokuly-rpc-stream: no base URL (tokuly-setup --base-url URL or --base-url URL)' >&2
        return 2
    end
    set base_url (string trim -r -c '/' -- $base_url)

    set -l tmp_body (mktemp)
    set -l tmp_resp (mktemp)
    set -l tmp_hdr (mktemp)
    if test -n "$body_file"
        cat $body_file >$tmp_body
    else if test -n "$body"
        printf '%s' $body >$tmp_body
    else if not isatty stdin
        cat >$tmp_body
    else
        printf '{}' >$tmp_body
    end
    if test ! -s $tmp_body
        printf '{}' >$tmp_body
    end

    set -l curl_args -sS -N --raw -X POST "$base_url/$service/$method"
    set curl_args $curl_args -H 'Content-Type: application/connect+json'
    set curl_args $curl_args -H 'Accept: application/connect+json'
    set curl_args $curl_args -H 'Connect-Protocol-Version: 1'
    set curl_args $curl_args -H 'User-Agent: tokuly-fish/0.1.0'
    if test -n "$token"
        set curl_args $curl_args -H "Authorization: Bearer $token"
    end
    if test -n "$platform"
        set curl_args $curl_args -H "Tokuly-Client-Platform: $platform"
    end

    curl $curl_args --data-binary "@$tmp_body" -D $tmp_hdr -o $tmp_resp --max-time $timeout 2>/dev/null
    set -l curl_rc $status
    if test $curl_rc -ne 0
        echo "TOKULY_ERROR status=0 code=transport_error message=curl exit $curl_rc reason=" >&2
        set -g tokuly_last_status 0
        set -g tokuly_last_code transport_error
        rm -f $tmp_body $tmp_resp $tmp_hdr
        return 1
    end

    set -l http_code (head -n 1 $tmp_hdr | string replace -r '.* ([0-9]{3}).*' '$1')
    if test "$http_code" != 200
        __tokuly_print_error $tmp_resp $http_code $tmp_hdr
        set -l rc $status
        rm -f $tmp_body $tmp_resp $tmp_hdr
        return $rc
    end

    set -l reason (__tokuly_header_value $tmp_hdr 'x-tokuly-error')
    set -g tokuly_last_status 200
    set -g tokuly_last_reason $reason

    python3 (__tokuly_lib_dir)"/envelope.py" --decode-messages $tmp_resp --error-file $tmp_body.err
    set -l rc $status
    if test $rc -ne 0
        # End-frame carried a Connect error: surface code/message for branching.
        if test -f $tmp_body.err
            set -l err_lines (cat $tmp_body.err)
            if test (count $err_lines) -ge 1; set -g tokuly_last_code $err_lines[1]; end
            if test (count $err_lines) -ge 2; set -g tokuly_last_message $err_lines[2]; end
            rm -f $tmp_body.err
        end
        if test -z "$tokuly_last_code"; set -g tokuly_last_code stream_error; end
    end
    rm -f $tmp_body $tmp_resp $tmp_hdr
    return $rc
end
