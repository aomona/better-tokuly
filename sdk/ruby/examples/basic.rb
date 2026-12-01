# frozen_string_literal: true

# Minimal Tokuly Ruby SDK example.
#
# Runs entirely offline against the bundled contract mock (no real
# Tokuly credentials needed):
#
#   gem install google-protobuf
#   ruby -Ilib examples/basic.rb
$LOAD_PATH.unshift File.expand_path("../lib", __dir__)
$LOAD_PATH.unshift File.expand_path("../test", __dir__)
$stdout.sync = true

require "tokuly"
require "support/contract_mock"

server = ContractMock::Server.new
puts "mock: #{server.url}"

client = Tokuly::Client.new(
  base_url: server.url,
  access_token: "contract-token",
  client_platform: "tokuly-ruby-example/0.1.0",
  use_binary_format: true # set false for Connect JSON (protoJSON)
)

# 1. Typed unary call with keyword arguments (idiomatic snake_case).
auth = client.service("tokuly.identity.v1.AuthService")
caps = auth.get_auth_capabilities({})
puts "passkeys available: #{caps.capabilities.passkeys_available}"

res = auth.sign_in(
  identifier: "alice",
  password: "secret",
  client: {
    platform: :PLATFORM_ANDROID, # enums accept Symbols, Strings or Integers
    device_name: "Pixel 10",
    app_version: "1.0.0",
    device_id: "device-1",
    locale: "ja-JP",
    time_zone: "Asia/Tokyo"
  }
)
puts "signed in: access_token=#{res.access_token} session=#{res.session_id}"

# 2. Generic escape hatch (same call without a generated method).
same = client.call("tokuly.identity.v1.AuthService", "SignIn",
                   { identifier: "alice", password: "secret" })
puts "generic call ok: #{!same.session_id.empty?}"

# 3. Server streaming: Enumerator (lazy, incremental) ...
locations = client.service("tokuly.geo.v1.LocationService")
locations.watch_friend_locations({}).each do |msg|
  puts "friend location: #{msg.location.user_id}"
end

# ... or block form (recommended when exiting early).
locations.watch_friend_locations({}) do |msg|
  puts "block form: #{msg.location.user_id}"
end

# 4. Errors preserve HTTP status, code, message, details and x-tokuly-error.
begin
  auth.check_handle(handle: "rate-limited")
rescue Tokuly::ConnectError => e
  puts "error: http=#{e.http_status} code=#{e.code} reason=#{e.reason}"
  puts "message: #{e.message}"
end

# 5. Stream errors surface while iterating.
begin
  locations.watch_live_share(token: "expired-token").to_a
rescue Tokuly::ConnectError => e
  puts "stream error: code=#{e.code} message=#{e.message}"
end

server.close
puts "done"
