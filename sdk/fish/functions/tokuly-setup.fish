# Tokuly fish SDK — client configuration.
#
# Usage:
#   tokuly-setup --base-url https://api.tokuly.example --token $TOKEN
#   tokuly-setup --show
#
# Settings are exported globals (tokuly_base_url, tokuly_token,
# tokuly_timeout, tokuly_client_platform) so they work in scripts and
# interactive shells. A per-call flag on tokuly-rpc always wins.

function tokuly-setup --description 'Configure the Tokuly fish SDK client'
    set -l base_url ''
    set -l token ''
    set -l timeout ''
    set -l platform ''
    set -l clear_token 0
    set -l show 0

    set -l i 1
    while test $i -le (count $argv)
        switch $argv[$i]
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
            case --clear-token
                set clear_token 1
            case --show
                set show 1
            case -h --help
                echo 'usage: tokuly-setup --base-url URL [--token TOKEN] [--timeout SECS] [--platform NAME] [--clear-token] [--show]'
                return 0
            case '*'
                echo "tokuly-setup: unknown flag $argv[$i]" >&2
                return 2
        end
        set i (math $i + 1)
    end

    if test $show -eq 1
        echo "base_url=$tokuly_base_url"
        if set -q tokuly_token; and test -n "$tokuly_token"
            echo 'token=<set>'
        else
            echo 'token=<unset>'
        end
        echo "timeout=$tokuly_timeout"
        echo "platform=$tokuly_client_platform"
        return 0
    end

    if test -n "$base_url"
        set -gx tokuly_base_url (string trim -r -c '/' -- $base_url)
    end
    if test -n "$token"
        set -gx tokuly_token $token
    end
    if test $clear_token -eq 1
        set -e tokuly_token
    end
    if test -n "$timeout"
        set -gx tokuly_timeout $timeout
    end
    if test -n "$platform"
        set -gx tokuly_client_platform $platform
    end
end

function tokuly-version --description 'Print the Tokuly fish SDK version'
    echo 'tokuly-fish 0.1.0 (Tier 3 transport SDK)'
end
