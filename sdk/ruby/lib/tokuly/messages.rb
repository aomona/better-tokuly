# frozen_string_literal: true

require_relative "descriptors"
require_relative "errors"

module Tokuly
  # Coerces user input into typed protobuf request messages.
  #
  # Every RPC accepts one of:
  # - a typed message instance (passed through untouched),
  # - a Hash of fields (snake_case or lowerCamelCase keys), or
  # - keyword arguments (idiomatic Ruby: snake_case).
  #
  # Hash keys are normalized against the message descriptor, so both
  # `device_id:` and `"deviceId"` work, including inside nested messages,
  # repeated message fields and map values. Enum fields accept Symbols,
  # Strings or Integers; bytes accept binary Strings; int64 accepts
  # Integers; Timestamps accept `Google::Protobuf::Timestamp` instances
  # (or parsed from protoJSON strings when going through JSON).
  module Messages
    class << self
      # @raise [Tokuly::DescriptorError] for unknown types.
      # @raise [TypeError] for unusable input.
      def coerce(full_type_name, request, fields = {})
        klass = Descriptors.message_class(full_type_name)
        return request if request.is_a?(klass)

        merged =
          if request.nil?
            normalize_keys(klass.descriptor, fields)
          elsif request.is_a?(Hash)
            normalize_keys(klass.descriptor, request).merge(normalize_keys(klass.descriptor, fields))
          else
            raise TypeError, "expected #{full_type_name} message, Hash or nil; got #{request.class}"
          end
        klass.new(**merged)
      rescue Google::Protobuf::TypeError => e
        raise TypeError, "invalid fields for #{full_type_name}: #{e.message}"
      end

      # Builds a typed message from a protoJSON-decoded Hash.
      def from_json_hash(full_type_name, hash)
        klass = Descriptors.message_class(full_type_name)
        return klass.new if hash.nil? || (hash.respond_to?(:empty?) && hash.empty?)

        require "json"
        klass.decode_json(JSON.generate(hash))
      end

      private

      # Recursively rewrites Hash keys to descriptor field names so that
      # lowerCamelCase protoJSON keys work wherever protobuf constructors
      # expect snake_case names.
      def normalize_keys(descriptor, hash)
        return {} if hash.nil? || hash.empty?

        index = field_index(descriptor)
        out = {}
        hash.each do |key, value|
          field = index[key.to_s] || index[camel_to_snake(key.to_s)]
          if field.nil?
            out[key.to_sym] = value
          else
            out[field.name.to_sym] = normalize_value(field, value)
          end
        end
        out
      end

      def field_index(descriptor)
        index = {}
        descriptor.each do |field|
          index[field.name] = field
          begin
            index[field.json_name] = field
          rescue StandardError
            # older runtimes without json_name: fall back to computed name
          end
          index[snake_to_camel(field.name)] = field
        end
        index
      end

      def normalize_value(field, value)
        return value if value.nil?

        type = field.type rescue nil
        if type == :message
          sub = (field.subtype rescue nil)
          if sub
            begin
              if sub.msgclass == Google::Protobuf::Timestamp
                return coerce_timestamp(value)
              elsif sub.msgclass == Google::Protobuf::Duration
                return coerce_duration(value)
              end
            rescue StandardError
              nil
            end
            if value.is_a?(Hash)
              return normalize_keys(sub, value)
            elsif value.is_a?(Array)
              return value.map { |v| v.is_a?(Hash) ? normalize_keys(sub, v) : v }
            end
          elsif value.is_a?(Hash)
            return value
          end
        end
        value
      end

      # Accepts Time, DateTime, Integer (unix seconds) and RFC 3339
      # Strings in addition to Google::Protobuf::Timestamp instances.
      def coerce_timestamp(value)
        return value if value.is_a?(Google::Protobuf::Timestamp)

        require "time"
        time =
          case value
          when Time then value
          when DateTime then value.to_time
          when Integer then Time.at(value).utc
          when String then Time.iso8601(value)
          else return value
          end
        Google::Protobuf::Timestamp.new(seconds: time.to_i, nanos: time.nsec)
      end

      # Accepts Numeric seconds and "3.2s" Strings in addition to
      # Google::Protobuf::Duration instances.
      def coerce_duration(value)
        return value if value.is_a?(Google::Protobuf::Duration)

        case value
        when Numeric
          Google::Protobuf::Duration.new(seconds: value.to_i,
                                         nanos: ((value - value.to_i) * 1_000_000_000).to_i)
        when String
          if value =~ /\A(-?\d+)(?:\.(\d+))?s\z/
            nanos = ($2 || "").ljust(9, "0")[0, 9].to_i
            Google::Protobuf::Duration.new(seconds: $1.to_i, nanos: $1.start_with?("-") ? -nanos : nanos)
          else
            value
          end
        else
          value
        end
      end

      def camel_to_snake(str)
        str.gsub(/([A-Z]+)([A-Z][a-z])/, '\1_\2')
           .gsub(/([a-z\d])([A-Z])/, '\1_\2')
           .downcase
      end

      def snake_to_camel(str)
        head, *tail = str.split("_")
        head + tail.map(&:capitalize).join
      end
    end
  end
end
