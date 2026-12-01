# Tokuly fish SDK — loader.
# Source this file from your shell or script:
#   source /path/to/sdk/fish/init.fish
#
# It defines tokuly-setup / tokuly-rpc / tokuly-rpc-stream, the
# generated per-RPC wrappers, and the service catalog helpers. Requires:
# fish >= 3.0, curl, python3.

set -g __tokuly_root (dirname (status filename))

source $__tokuly_root/functions/tokuly-setup.fish
source $__tokuly_root/functions/__tokuly_helpers.fish
source $__tokuly_root/functions/tokuly-rpc.fish
source $__tokuly_root/functions/tokuly-rpc-stream.fish
source $__tokuly_root/generated/services.fish
source $__tokuly_root/generated/methods.fish

if not set -q tokuly_timeout
    set -g tokuly_timeout 30
end
if not set -q tokuly_client_platform
    set -g tokuly_client_platform fish
end
