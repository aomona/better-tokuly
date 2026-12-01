# Tokuly fish SDK — generic unary Connect RPC.
#
# Usage:
#   tokuly-rpc SERVICE METHOD [--body JSON] [--body-file FILE]
#       [--base-url URL] [--token TOKEN] [--timeout SECS]
#       [--platform NAME] [--header-file FILE]
#
# If --body/--body-file is absent and stdin is piped, the body is read from
# stdin. Without any body an empty JSON object {} is sent.
#
# Connect JSON is used (Content-Type: application/json). protoJSON field
# names are passed through untouched, so client code must use lowerCamelCase
# names as defined by the protobuf schema.
#
# On success the response body is printed to stdout (exit 0). On failure a
# TOKULY_ERROR line is printed to stderr (exit 1) and the globals
# tokuly_last_status/code/message/reason/raw are set for branching:
#   tokuly-rpc ...; or switch $tokuly_last_code; case permission_denied; ...; end

function tokuly-rpc --description 'Call a unary Tokuly Connect RPC (JSON)'
    if test (count $argv) -lt 2
        echo 'usage: tokuly-rpc SERVICE METHOD [--body JSON] [--body-file FILE] [--base-url URL] [--token TOKEN] [--timeout SECS] [--platform NAME] [--header-file FILE]' >&2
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
    set -l header_file ''
    set -l i 1
    while test $i -le (count $argv)
        switch $argv[$i]
            case --body
                set i (math $i + 1)
                test $i -le (count $argv); or begin; echo 'tokuly-rpc: --body needs a value' >&2; return 2; end
                set body $argv[$i]
            case --body-file
                set i (math $i + 1)
                test $i -le (count $argv); or begin; echo 'tokuly-rpc: --body-file needs a value' >&2; return 2; end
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
            case --header-file
                set i (math $i + 1)
                set header_file $argv[$i]
            case -h --help
                echo 'usage: tokuly-rpc SERVICE METHOD [--body JSON] [--body-file FILE] [--base-url URL] [--token TOKEN] [--timeout SECS] [--platform NAME] [--header-file FILE]' >&2
                return 0
            case '*'
                echo "tokuly-rpc: unknown flag $argv[$i]" >&2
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
        echo 'tokuly-rpc: no base URL (tokuly-setup --base-url URL or --base-url URL)' >&2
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

    set -l curl_args -sS -X POST "$base_url/$service/$method"
    set curl_args $curl_args -H 'Content-Type: application/json'
    set curl_args $curl_args -H 'Accept: application/json'
    set curl_args $curl_args -H 'Connect-Protocol-Version: 1'
    set curl_args $curl_args -H 'User-Agent: tokuly-fish/0.1.0'
    if test -n "$token"
        set curl_args $curl_args -H "Authorization: Bearer $token"
    end
    if test -n "$platform"
        set curl_args $curl_args -H "Tokuly-Client-Platform: $platform"
    end

    set -l http_code (curl $curl_args --data-binary "@$tmp_body" -D $tmp_hdr -o $tmp_resp -w '%{http_code}' --max-time $timeout 2>/dev/null)
    set -l curl_rc $status
    if test $curl_rc -ne 0
        set -g tokuly_last_status 0
        set -g tokuly_last_code 'transport_error'
        set -g tokuly_last_message "curl exit $curl_rc"
        set -g tokuly_last_reason ''
        set -g tokuly_last_raw ''
        echo "TOKULY_ERROR status=0 code=transport_error message=curl exit $curl_rc reason=" >&2
        rm -f $tmp_body $tmp_resp $tmp_hdr
        return 1
    end

    if test -n "$header_file"
        cp $tmp_hdr $header_file
    end

    if test "$http_code" = 200
        set -g tokuly_last_status 200
        cat $tmp_resp
        rm -f $tmp_body $tmp_resp $tmp_hdr
        return 0
    end

    __tokuly_print_error $tmp_resp $http_code $tmp_hdr
    set -l rc $status
    rm -f $tmp_body $tmp_resp $tmp_hdr
    return $rc
end
