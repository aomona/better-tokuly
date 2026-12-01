# frozen_string_literal: true

require_relative "messages"
require_relative "errors"

module Tokuly
  # Base class of every generated service client.
  #
  # Subclasses declare `SERVICE_NAME` and an `RPCS` metadata hash (both
  # generated from `sdk/catalog/rpcs.json`) and gain one Ruby method per
  # RPC. Requests accept a typed message, a Hash, or keyword arguments;
  # responses are typed `Google::Protobuf::Message` instances.
  class ServiceClient
    # @return [Tokuly::Client] the owning client (config + transport).
    attr_reader :client

    def initialize(client)
      @client = client
    end

    # Fully-qualified proto service name, e.g. "tokuly.identity.v1.AuthService".
    def service_name
      self.class::SERVICE_NAME
    end

    # Low-level escape hatch: call any RPC of this service by proto name.
    #
    # Returns a typed message for unary RPCs and an Enumerator (or yields
    # when a block is given) for server-streaming RPCs.
    def call(rpc_name, request = nil, headers: nil, timeout: nil, **fields, &block)
      rpc = rpc_meta(rpc_name)
      if rpc[:kind] == :server_streaming
        streaming(rpc_name, request, fields, headers: headers, timeout: timeout, &block)
      else
        unary(rpc_name, request, fields, headers: headers, timeout: timeout)
      end
    end

    protected

    def unary(rpc_name, request, fields, headers:, timeout:)
      rpc = rpc_meta(rpc_name)
      unless rpc[:kind] == :unary
        raise UnknownRpc, "#{rpc_name} on #{service_name} is server-streaming; use the streaming method"
      end

      message = Messages.coerce(rpc[:request_type], request, fields)
      client.transport.unary(client, rpc, message, headers: headers, timeout: timeout)
    end

    def streaming(rpc_name, request, fields, headers:, timeout:, &block)
      rpc = rpc_meta(rpc_name)
      unless rpc[:kind] == :server_streaming
        raise UnknownRpc, "#{rpc_name} on #{service_name} is unary; use the unary method"
      end

      message = Messages.coerce(rpc[:request_type], request, fields)
      client.transport.streaming(client, rpc, message, headers: headers, timeout: timeout, &block)
    end

    private

    def rpc_meta(rpc_name)
      rpc = self.class::RPCS[rpc_name.to_s]
      raise UnknownRpc, "unknown RPC #{rpc_name} on #{service_name}" if rpc.nil?

      rpc
    end
  end
end
