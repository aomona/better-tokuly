# frozen_string_literal: true

require "google/protobuf"
require_relative "errors"

module Tokuly
  # Loads the compiler-validated Tokuly `FileDescriptorSet` (vendored by
  # `codegen/generate.rb` from `sdk/ir/descriptors.bin`) into the
  # `google-protobuf` runtime pool and exposes typed message classes.
  #
  # Every request/response object in this SDK is a real
  # `Google::Protobuf::Message` subclass: binary and protoJSON
  # serialization, field presence, oneofs, enums, int64/bytes/Timestamp
  # mapping and validation all follow the proto schema — nothing is
  # hand-parsed from `.proto` text.
  module Descriptors
    DESCRIPTORS_BIN = File.expand_path("generated/descriptors.bin", __dir__)

    @loaded = false
    @mutex = Mutex.new

    class << self
      # The shared descriptor pool with all Tokuly files registered.
      def pool
        load_once!
        Google::Protobuf::DescriptorPool.generated_pool
      end

      # Returns the typed message class for a fully-qualified name such as
      # "tokuly.identity.v1.SignInRequest".
      #
      # @raise [Tokuly::DescriptorError] when the type is unknown.
      def message_class(full_name)
        load_once!
        desc = Google::Protobuf::DescriptorPool.generated_pool.lookup(full_name.to_s)
        raise DescriptorError, "unknown message type #{full_name}" if desc.nil?

        desc.msgclass
      end

      # True when a message type is known to the pool.
      def known_message?(full_name)
        load_once!
        !Google::Protobuf::DescriptorPool.generated_pool.lookup(full_name.to_s).nil?
      end

      # Expected SHA-256 of the vendored descriptor set.
      def expected_sha256
        require_relative "generated/metadata"
        Tokuly::Generated::DESCRIPTOR_SHA256
      end

      private

      def load_once!
        return if @loaded

        @mutex.synchronize do
          next if @loaded

          unless File.file?(DESCRIPTORS_BIN)
            raise DescriptorError, "missing #{DESCRIPTORS_BIN}; run codegen/generate.rb"
          end

          require "google/protobuf/descriptor_pb"
          set = Google::Protobuf::FileDescriptorSet.decode(File.binread(DESCRIPTORS_BIN))
          pool = Google::Protobuf::DescriptorPool.generated_pool
          set.file.each do |file|
            begin
              pool.add_serialized_file(Google::Protobuf::FileDescriptorProto.encode(file))
            rescue Google::Protobuf::TypeError => e
              # Well-known types may already be registered by the runtime
              # (e.g. when grpc is loaded in the same process).
              raise unless e.message.include?("duplicate file name")
            end
          end
          materialize_message_classes(pool, set)
          @loaded = true
        end
      end

      # Instantiates the Ruby class of every message (including nested
      # types), exactly like generated `_pb.rb` files do at require time.
      # This is required: decoding a message whose submessage class was
      # never materialized leaves unreadable submessage fields.
      def materialize_message_classes(pool, set)
        set.file.each do |file|
          prefix = file.package.empty? ? "" : "#{file.package}."
          materialize_nested(pool, file.message_type, prefix)
        end
      end

      def materialize_nested(pool, messages, namespace)
        messages.each do |message|
          full_name = "#{namespace}#{message.name}"
          desc = pool.lookup(full_name)
          desc.msgclass unless desc.nil?
          materialize_nested(pool, message.nested_type, "#{full_name}.")
        end
      end
    end
  end
end
