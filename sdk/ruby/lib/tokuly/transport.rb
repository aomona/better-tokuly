# frozen_string_literal: true

require "net/http"
require "uri"
require "json"
require_relative "errors"
require_relative "messages"
require_relative "descriptors"
require_relative "envelope"

module Tokuly
  # Connect-protocol transport over `net/http` (stdlib, no extra runtime
  # dependencies).
  #
  # - Unary RPCs use `application/proto` by default and fall back to
  #   `application/json` (protoJSON with lowerCamelCase names) when the
  #   client is configured with `use_binary_format: false`.
  # - Server-streaming RPCs use `application/connect+proto` /
  #   `application/connect+json` envelopes and decode messages
  #   incrementally as chunks arrive.
  class Transport
    CONNECT_VERSION = "1"

    def unary(client, rpc, message, headers: nil, timeout: nil)
      binary = client.use_binary_format
      content_type = binary ? "application/proto" : "application/json"
      body = binary ? Google::Protobuf.encode(message) : Google::Protobuf.encode_json(message)
      status, resp_headers, resp_body = post(client, rpc[:path], body, content_type,
                                             headers: headers, timeout: timeout)
      if status == 200
        decode_message(rpc[:response_type], resp_body, binary: binary)
      else
        raise ConnectError.from_http(status, resp_headers, resp_body)
      end
    end

    # Returns an Enumerator of typed response messages when no block is
    # given; otherwise yields each message to the block.
    #
    # A Connect error delivered in the end frame is raised (from the
    # Enumerator on iteration, or from this method with a block).
    def streaming(client, rpc, message, headers: nil, timeout: nil, &block)
      return enum_for(:streaming, client, rpc, message, headers: headers, timeout: timeout) unless block

      run_stream(client, rpc, message, headers: headers, timeout: timeout, &block)
    end

    private

    def run_stream(client, rpc, message, headers: nil, timeout: nil)
      binary = client.use_binary_format
      content_type = binary ? "application/connect+proto" : "application/connect+json"
      payload = binary ? Google::Protobuf.encode(message) : Google::Protobuf.encode_json(message)
      body = ConnectEnvelope.encode(payload)
      uri = URI.join(client.base_url + "/", rpc[:path].sub(%r{\A/}, ""))
      http = build_http(uri, client, timeout)
      begin
        http.start
      rescue Net::OpenTimeout, SocketError, SystemCallError, OpenSSL::SSL::SSLError => e
        raise TransportError, "stream #{rpc[:path]} failed: #{e.message}"
      end
      begin
        request = Net::HTTP::Post.new(uri.request_uri, base_headers(client, content_type, headers))
        request.body = body
        parser = ConnectEnvelope::Parser.new
        status = nil
        resp_headers = nil
        begin
          http.request(request) do |response|
            status = response.code.to_i
            resp_headers = response_headers(response)
            if status != 200
              err_body = +"".b
              response.read_body { |chunk| err_body += chunk.b }
              raise ConnectError.from_http(status, resp_headers, err_body)
            end
            # Incremental decode: each chunk is parsed as it arrives and
            # complete messages are yielded immediately.
            response.read_body do |chunk|
              parser.feed(chunk).each do |flags, frame_payload|
                if flags == ConnectEnvelope::FLAG_MESSAGE
                  yield decode_message(rpc[:response_type], frame_payload, binary: binary)
                else
                  trailer = parse_trailer(frame_payload)
                  err = ConnectError.from_end_frame(trailer, resp_headers)
                  raise err unless err.nil?
                end
              end
            end
          end
        rescue Tokuly::Error
          raise
        rescue Net::ReadTimeout, SocketError, SystemCallError, OpenSSL::SSL::SSLError => e
          raise TransportError, "stream #{rpc[:path]} failed: #{e.message}"
        rescue StandardError => e
          raise TransportError, "stream #{rpc[:path]} failed: #{e.message}"
        end
      ensure
        begin
          http.finish if http.started?
        rescue StandardError
          nil
        end
      end
    end

    def decode_message(full_type_name, bytes, binary:)
      klass = Descriptors.message_class(full_type_name)
      if binary
        klass.decode(bytes)
      else
        text = bytes.dup.force_encoding(Encoding::UTF_8).scrub
        klass.decode_json(text.empty? ? "{}" : text)
      end
    end

    def parse_trailer(payload)
      JSON.parse(payload.dup.force_encoding(Encoding::UTF_8).scrub)
    rescue JSON::ParserError
      {}
    end

    def base_headers(client, content_type, extra)
      headers = {
        "content-type" => content_type,
        "connect-protocol-version" => CONNECT_VERSION,
        "accept" => content_type,
        "user-agent" => "tokuly-ruby/#{Tokuly::VERSION}"
      }
      platform = client.client_platform
      headers["x-tokuly-client"] = platform unless platform.nil? || platform.empty?
      token = client.resolve_access_token
      headers["authorization"] = "Bearer #{token}" unless token.nil? || token.empty?
      (client.headers || {}).each { |k, v| headers[k.to_s.downcase] = v.to_s }
      (extra || {}).each { |k, v| headers[k.to_s.downcase] = v.to_s }
      headers
    end

    def build_http(uri, client, timeout)
      http = Net::HTTP.new(uri.host, uri.port)
      http.use_ssl = uri.scheme == "https"
      http.open_timeout = client.open_timeout
      http.read_timeout = timeout || client.timeout
      http
    end

    def post(client, path, body, content_type, headers:, timeout:)
      uri = URI.join(client.base_url + "/", path.sub(%r{\A/}, ""))
      request = Net::HTTP::Post.new(uri.request_uri, base_headers(client, content_type, headers))
      request.body = body
      begin
        response = build_http(uri, client, timeout).request(request)
      rescue Net::OpenTimeout, Net::ReadTimeout, SocketError, SystemCallError, OpenSSL::SSL::SSLError => e
        raise TransportError, "request to #{path} failed: #{e.message}"
      end
      [response.code.to_i, response_headers(response), response.body.to_s.b]
    end

    def response_headers(response)
      out = {}
      response.each_header { |k, v| out[k.to_s.downcase] = v.to_s }
      out
    end
  end
end
