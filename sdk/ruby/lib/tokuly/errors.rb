# frozen_string_literal: true

module Tokuly
  # Base class for all Tokuly SDK errors.
  class Error < StandardError; end

  # A Connect-protocol error returned by the server.
  #
  # Preserves everything the wire provides so callers can branch
  # mechanically: HTTP status, Connect `code`/`message`/`details`,
  # response headers/metadata, the `x-tokuly-error` machine-readable
  # reason, and the raw body for non-JSON gateway failures.
  class ConnectError < Error
    # Connect error code as a snake_case string (e.g. "resource_exhausted").
    # Nil when the body was not a Connect error (e.g. gateway HTML).
    attr_reader :code
    # HTTP status of the response (Integer) or nil for mid-stream errors
    # that arrived inside an end frame on an otherwise-200 response.
    attr_reader :http_status
    # Raw detail entries exactly as sent on the wire (Array of Hash).
    attr_reader :details
    # Downcased response headers (Hash String => String).
    attr_reader :headers
    # Value of the `x-tokuly-error` response header, if present.
    attr_reader :reason
    # Raw response body (String, possibly binary). Always kept so
    # non-JSON error bodies are not lost.
    attr_reader :raw_body

    def initialize(message = "", code: nil, http_status: nil, details: [],
                   headers: {}, reason: nil, raw_body: nil)
      super(message)
      @message_text = message.to_s
      @code = code
      @http_status = http_status
      @details = details.freeze
      @headers = headers.freeze
      @reason = reason
      @raw_body = raw_body
    end

    # The raw server-side message, without SDK decorations.
    def message
      @message_text
    end

    def to_s
      parts = []
      parts << "http_status=#{http_status}" unless http_status.nil?
      parts << "code=#{code}" unless code.nil?
      parts << "reason=#{reason}" unless reason.nil?
      return @message_text if parts.empty?

      "#{@message_text} (#{parts.join(", ")})"
    end

    # Builds a ConnectError from an HTTP error response.
    def self.from_http(http_status, headers, body)
      headers = downcase_headers(headers)
      reason = headers["x-tokuly-error"]
      raw = body.nil? ? nil : body.dup.force_encoding(Encoding::BINARY)
      parsed = parse_json_object(raw)
      if parsed && parsed["code"].is_a?(String)
        new(parsed["message"].to_s,
            code: parsed["code"],
            http_status: http_status,
            details: Array(parsed["details"]),
            headers: headers,
            reason: reason,
            raw_body: raw)
      else
        text = raw.nil? ? "" : raw.dup.force_encoding(Encoding::UTF_8).scrub
        new(text.empty? ? "HTTP #{http_status}" : text,
            code: nil,
            http_status: http_status,
            details: [],
            headers: headers,
            reason: reason,
            raw_body: raw)
      end
    end

    # Builds a ConnectError from a Connect end-frame payload
    # (`{"metadata": {...}, "error": {...}?}`) of a 200 streaming response.
    def self.from_end_frame(payload_hash, response_headers = {})
      headers = downcase_headers(response_headers)
      err = payload_hash.is_a?(Hash) ? payload_hash["error"] : nil
      return nil if err.nil?

      reason = headers["x-tokuly-error"]
      details = err.is_a?(Hash) ? Array(err["details"]) : []
      new(err.is_a?(Hash) ? err["message"].to_s : err.to_s,
          code: err.is_a?(Hash) ? err["code"] : nil,
          http_status: nil,
          details: details,
          headers: headers,
          reason: reason,
          raw_body: nil)
    end

    def self.downcase_headers(headers)
      out = {}
      (headers || {}).each { |k, v| out[k.to_s.downcase] = Array(v).join(", ") }
      out
    end

    def self.parse_json_object(raw)
      return nil if raw.nil? || raw.empty?

      require "json"
      parsed = JSON.parse(raw.dup.force_encoding(Encoding::UTF_8).scrub)
      parsed.is_a?(Hash) ? parsed : nil
    rescue JSON::ParserError
      nil
    end
  end

  # Raised for transport-level failures (DNS, refused connection, TLS,
  # timeouts). The original exception is available via `#cause`.
  class TransportError < Error; end

  # Raised when `Client#service` is called with an unknown service name.
  class UnknownService < Error; end

  # Raised when an RPC name is not part of a service.
  class UnknownRpc < Error; end

  # Raised when a message type cannot be resolved from the descriptor pool.
  class DescriptorError < Error; end
end
