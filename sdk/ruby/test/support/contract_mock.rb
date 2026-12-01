# frozen_string_literal: true

require "webrick"
require "json"
require "socket"

$LOAD_PATH.unshift File.expand_path("../../lib", __dir__)
require "tokuly"

# In-process Connect mock driven by the shared language-neutral vectors in
# `sdk/contract/cases.json` (plus RPC metadata from `sdk/catalog/rpcs.json`
# for request/response types). No real Tokuly credentials are needed.
#
# Speaks real Connect framing so the SDK is tested on the wire:
# - unary `application/json` and `application/proto`
# - server-streaming `application/connect+json` and `application/connect+proto`
# - Connect JSON errors, `x-tokuly-error`, and non-JSON gateway errors
# - records every request at GET /__contract/requests (reset via POST /__contract/reset)
module ContractMock
  CASES_JSON = File.expand_path("../../../contract/cases.json", __dir__)
  RPCS_JSON = File.expand_path("../../../catalog/rpcs.json", __dir__)

  class Server
    attr_reader :url

    def initialize
      @document = JSON.parse(File.read(CASES_JSON))
      @rpcs = {}
      JSON.parse(File.read(RPCS_JSON))["services"].each do |svc|
        svc["methods"].each do |m|
          @rpcs["#{svc["name"]}/#{m["name"]}"] = {
            kind: m["kind"],
            request_type: m["requestType"],
            response_type: m["responseType"],
            path: m["path"]
          }
        end
      end
      @requests = []
      @mutex = Mutex.new
      port = free_port
      @server = WEBrick::HTTPServer.new(
        BindAddress: "127.0.0.1", Port: port,
        Logger: WEBrick::Log.new(File::NULL), AccessLog: []
      )
      @server.mount_proc("/") { |req, res| handle(req, res) }
      @thread = Thread.new { @server.start }
      # Wait until the server thread has finished starting. Without this,
      # a fast test can reach #close before the shutdown pipe exists and
      # WEBrick's shutdown becomes a no-op (the join would hang forever).
      deadline = Process.clock_gettime(Process::CLOCK_MONOTONIC) + 15
      sleep 0.01 until @server.status == :Running ||
                        Process.clock_gettime(Process::CLOCK_MONOTONIC) > deadline
      unless @server.status == :Running
        raise "contract mock server failed to start (status=#{@server.status})"
      end
      @url = "http://127.0.0.1:#{port}"
    end

    def close
      @server.shutdown
      unless @thread.join(15)
        @thread.kill
        raise "contract mock server failed to stop"
      end
    end

    def recorded_requests
      @mutex.synchronize { @requests.dup }
    end

    private

    def free_port
      socket = TCPServer.new("127.0.0.1", 0)
      port = socket.addr[1]
      socket.close
      port
    end

    def record(entry)
      @mutex.synchronize { @requests << entry }
    end

    def handle(req, res)
      if req.path == "/__contract/requests" && req.request_method == "GET"
        res["content-type"] = "application/json"
        res.body = JSON.generate({ requests: recorded_requests })
        return
      end
      if req.path == "/__contract/reset" && req.request_method == "POST"
        @mutex.synchronize { @requests.clear }
        res["content-type"] = "application/json"
        res.body = "{}"
        return
      end

      candidates = @document["cases"].select { |c| c.dig("request", "path") == req.path }
      if candidates.empty?
        res.status = 404
        res["content-type"] = "application/json"
        res.body = JSON.generate({ code: "not_found", message: "no contract case for #{req.path}" })
        return
      end

      content_type = (req["content-type"] || "").split(";").first.to_s.strip
      rpc = @rpcs[candidates.first["request"]["service"] + "/" + candidates.first["request"]["method"]]
      body = (req.body || "").b

      request_json = decode_request_json(rpc, content_type, body)
      record(method: req.request_method, path: req.path, headers: downcase(req.header),
             body: request_json, raw_body: body.dup.force_encoding(Encoding::UTF_8).scrub)

      kase = select_case(candidates, rpc, request_json)
      if kase.nil?
        res.status = 400
        res["content-type"] = "application/json"
        res.body = JSON.generate({ code: "invalid_argument", message: "no matching contract case body" })
        return
      end

      if kase["response"].key?("bodyText")
        res.status = kase["response"]["status"]
        (kase["response"]["headers"] || {}).each { |k, v| res[k] = v }
        res.body = kase["response"]["bodyText"]
        return
      end

      if kase.dig("expect", "kind") == "stream" || kase.dig("expect", "kind") == "streamError"
        serve_stream(res, rpc, kase, content_type)
      elsif kase.dig("response", "body", "code")
        serve_error(res, kase)
      else
        serve_unary(res, rpc, kase, content_type)
      end
    end

    def decode_request_json(rpc, content_type, body)
      return {} if body.nil? || body.empty?

      klass = Tokuly.message(rpc[:request_type])
      case content_type
      when "application/proto"
        JSON.parse(klass.encode_json(klass.decode(body)))
      when "application/connect+proto"
        _frames, payload = first_envelope(body)
        JSON.parse(klass.encode_json(klass.decode(payload)))
      when "application/connect+json"
        _frames, payload = first_envelope(body)
        JSON.parse(payload.dup.force_encoding(Encoding::UTF_8).scrub)
      else
        JSON.parse(body.dup.force_encoding(Encoding::UTF_8).scrub)
      end
    rescue StandardError
      {}
    end

    def select_case(candidates, rpc, request_json)
      return candidates.first if candidates.length == 1

      klass = Tokuly.message(rpc[:request_type])
      needle = klass.decode_json(JSON.generate(request_json))
      candidates.find do |c|
        klass.decode_json(JSON.generate(c.dig("request", "body") || {})) == needle
      end
    end

    def serve_unary(res, rpc, kase, content_type)
      binary = content_type == "application/proto"
      klass = Tokuly.message(rpc[:response_type])
      message = klass.decode_json(JSON.generate(kase.dig("response", "body") || {}))
      res.status = kase["response"]["status"]
      (kase["response"]["headers"] || {}).each { |k, v| res[k] = v }
      if binary
        res["content-type"] = "application/proto"
        res.body = klass.encode(message)
      else
        res["content-type"] = "application/json"
        res.body = klass.encode_json(message)
      end
    end

    def serve_error(res, kase)
      res.status = kase["response"]["status"]
      (kase["response"]["headers"] || {}).each { |k, v| res[k] = v }
      res["content-type"] = "application/json"
      res.body = JSON.generate(kase["response"]["body"])
    end

    def serve_stream(res, rpc, kase, content_type)
      binary = content_type == "application/connect+proto"
      klass = Tokuly.message(rpc[:response_type])
      stream = kase["response"]["stream"]
      out = +"".b
      (stream["messages"] || []).each do |msg_json|
        message = klass.decode_json(JSON.generate(msg_json))
        payload = binary ? klass.encode(message) : klass.encode_json(message)
        out += Tokuly::ConnectEnvelope.encode(payload)
      end
      end_json = { "metadata" => {} }
      end_json["error"] = stream["end"]["error"] if stream.dig("end", "error")
      out += Tokuly::ConnectEnvelope.encode(JSON.generate(end_json),
                                            flags: Tokuly::ConnectEnvelope::FLAG_END_STREAM)
      res.status = kase["response"]["status"]
      (kase["response"]["headers"] || {}).each { |k, v| res[k] = v }
      res["content-type"] = binary ? "application/connect+proto" : "application/connect+json"
      res.body = out
    end

    def first_envelope(body)
      frames, _rest = Tokuly::ConnectEnvelope.decode_all(body.b)
      raise "empty envelope" if frames.empty?

      flags, payload = frames.first
      raise "unexpected flags #{flags}" unless flags == Tokuly::ConnectEnvelope::FLAG_MESSAGE

      [flags, payload]
    end

    def downcase(header)
      out = {}
      header.each { |k, v| out[k.downcase] = Array(v).join(", ") }
      out
    end
  end
end
