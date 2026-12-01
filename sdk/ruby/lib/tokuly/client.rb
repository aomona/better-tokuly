# frozen_string_literal: true

require_relative "version"
require_relative "errors"
require_relative "transport"
require_relative "service_client"
require_relative "generated/services_registry"

module Tokuly
  # Entry point of the Tokuly Ruby SDK.
  #
  #   client = Tokuly::Client.new(
  #     base_url: "https://api.tokuly.example",
  #     access_token: ENV["TOKULY_ACCESS_TOKEN"], # or -> { refresh_token() }
  #     client_platform: "my-app/1.2.3",
  #     timeout: 30
  #   )
  #   auth = client.service("tokuly.identity.v1.AuthService")
  #   res = auth.get_auth_capabilities({})
  class Client
    # @return [String] base URL without trailing slash.
    attr_reader :base_url
    # @return [Float] default per-request read timeout in seconds.
    attr_reader :timeout
    # @return [Float] TCP/TLS connect timeout in seconds.
    attr_reader :open_timeout
    # @return [Boolean] true for `application/proto`, false for Connect JSON.
    attr_reader :use_binary_format
    # @return [String, nil] platform tag sent as `x-tokuly-client`.
    attr_reader :client_platform
    # @return [Hash] extra headers sent on every request.
    attr_reader :headers
    # @return [Tokuly::Transport] the Connect transport in use.
    attr_reader :transport

    # @param base_url [String] e.g. "https://api.tokuly.example" (required).
    # @param access_token [String, #call, nil] bearer token or zero-arity
    #   provider returning one. Sent as `Authorization: Bearer <token>`.
    # @param client_platform [String, nil] sent as `x-tokuly-client`.
    # @param timeout [Numeric] default read timeout in seconds.
    # @param open_timeout [Numeric] connect timeout in seconds.
    # @param use_binary_format [Boolean] Connect binary (`true`, default)
    #   or Connect JSON (`false`, protoJSON with lowerCamelCase names).
    # @param headers [Hash] extra headers merged into every request.
    # @param transport [Tokuly::Transport, nil] custom transport (testing).
    def initialize(base_url:, access_token: nil, client_platform: nil,
                   timeout: 60, open_timeout: 10, use_binary_format: true,
                   headers: {}, transport: nil)
      raise TypeError, "base_url is required" if base_url.nil? || base_url.to_s.empty?

      @base_url = base_url.to_s.sub(%r{/+\z}, "")
      @access_token = access_token
      @client_platform = client_platform
      @timeout = timeout
      @open_timeout = open_timeout
      @use_binary_format = use_binary_format
      @headers = headers || {}
      @transport = transport || Transport.new
      @services = {}
    end

    # Returns a typed client for any of the 123 generated services.
    #
    # @param name [String] fully-qualified service name, e.g.
    #   "tokuly.identity.v1.AuthService".
    # @raise [Tokuly::UnknownService] for unknown names.
    def service(name)
      key = name.to_s
      @services[key] ||= begin
        klass = Tokuly::SERVICE_CLIENTS[key]
        raise UnknownService, "unknown Tokuly service #{key}" if klass.nil?

        klass.new(self)
      end
    end

    # Low-level escape hatch: call any RPC without a generated method.
    # Returns a typed message for unary RPCs; an Enumerator (or yields)
    # for server-streaming RPCs.
    def call(service_name, rpc_name, request = nil, headers: nil, timeout: nil, **fields, &block)
      service(service_name).call(rpc_name, request, **fields, headers: headers, timeout: timeout, &block)
    end

    # Resolves the bearer token (supporting rotating providers).
    # @return [String, nil]
    def resolve_access_token
      token = @access_token
      token = token.call if token.respond_to?(:call)
      token.nil? ? nil : token.to_s
    end
  end
end
