# frozen_string_literal: true

require_relative "tokuly/version"
require_relative "tokuly/errors"
require_relative "tokuly/descriptors"
require_relative "tokuly/messages"
require_relative "tokuly/envelope"
require_relative "tokuly/transport"
require_relative "tokuly/service_client"
require_relative "tokuly/client"
require_relative "tokuly/generated/metadata"
require_relative "tokuly/generated/services_registry"

# Tokuly Ruby SDK — Tier 1 typed client for the Tokuly Connect API.
#
# All 123 services / 1155 RPCs are available as typed clients backed by
# `google-protobuf` message classes built from the compiler-validated
# descriptor set (`Tokuly::Generated::DESCRIPTOR_SHA256`).
module Tokuly
  class << self
    # Returns the typed message class for a fully-qualified type name.
    # @example Tokuly.message("tokuly.identity.v1.SignInRequest")
    def message(full_type_name)
      Descriptors.message_class(full_type_name)
    end

    # Returns the generated client class for a fully-qualified service name.
    def service_class(service_name)
      klass = SERVICE_CLIENTS[service_name.to_s]
      raise UnknownService, "unknown Tokuly service #{service_name}" if klass.nil?

      klass
    end

    # All fully-qualified service names covered by this SDK.
    def service_names
      SERVICE_CLIENTS.keys.sort
    end

    # Builds a client: `Tokuly.new_client(base_url: ..., access_token: ...)`.
    def new_client(**options)
      Client.new(**options)
    end
  end
end
