# frozen_string_literal: true

module Tokuly
  # Connect streaming envelope codec (`application/connect+proto` and
  # `application/connect+json`).
  #
  # Each frame is 5 header bytes (1 flag byte + 4-byte big-endian length)
  # followed by the payload. Flag `0x00` carries a message payload, flag
  # `0x02` carries the end-stream frame (`{"metadata": {...}}`, optionally
  # with an `"error"` member). Flag `0x01` (compressed) is never sent by
  # this SDK and is rejected on receipt.
  module ConnectEnvelope
    HEADER_SIZE = 5
    FLAG_MESSAGE = 0x00
    FLAG_COMPRESSED = 0x01
    FLAG_END_STREAM = 0x02

    class << self
      # Encodes one frame.
      def encode(payload, flags: FLAG_MESSAGE)
        payload = payload.b # binary
        [flags].pack("C") + [payload.bytesize].pack("N") + payload
      end

      # Decodes all complete frames in `buffer`, returning
      # `[[flags, payload], ...]` and the remaining incomplete tail.
      def decode_all(buffer)
        frames = []
        offset = 0
        while buffer.bytesize - offset >= HEADER_SIZE
          flags = buffer.getbyte(offset)
          length = buffer.byteslice(offset + 1, 4).unpack1("N")
          break if buffer.bytesize - offset - HEADER_SIZE < length

          payload = buffer.byteslice(offset + HEADER_SIZE, length)
          frames << [flags, payload]
          offset += HEADER_SIZE + length
        end
        [frames, offset.zero? ? buffer : buffer.byteslice(offset..-1)]
      end
    end

    # Incremental decoder: feed arbitrary TCP chunks, receive complete
    # frames. Responses are decoded as they arrive — the SDK never waits
    # for the stream to finish before yielding the first message.
    class Parser
      def initialize
        @buffer = "".b
      end

      # @return [Array<Array(Integer, String)>] complete `[flags, payload]` frames.
      def feed(chunk)
        @buffer += chunk.b
        frames, @buffer = ConnectEnvelope.decode_all(@buffer)
        frames.each do |flags, _|
          if flags == FLAG_COMPRESSED
            raise Tokuly::ConnectError.new(
              "compressed Connect frames are not supported",
              code: "unimplemented", http_status: 200
            )
          elsif flags != FLAG_MESSAGE && flags != FLAG_END_STREAM
            raise Tokuly::ConnectError.new(
              "unknown Connect frame flag #{flags}",
              code: "unknown", http_status: 200
            )
          end
        end
        frames
      end
    end
  end
end
