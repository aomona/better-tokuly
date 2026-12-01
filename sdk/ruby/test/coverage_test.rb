# frozen_string_literal: true

require_relative "test_helper"

# Verifies the SDK covers the complete Tokuly API surface: every service
# and RPC in `sdk/catalog/rpcs.json` has a generated, working client.
class CoverageTest < Minitest::Test
  RPCS_JSON = File.expand_path("../../catalog/rpcs.json", __dir__)

  def catalog
    @catalog ||= JSON.parse(File.read(RPCS_JSON))
  end

  def test_service_and_method_counts_match_catalog
    services = catalog.fetch("services")
    assert_equal catalog.fetch("serviceCount"), services.length
    assert_equal catalog.fetch("methodCount"),
                 services.sum { |s| s.fetch("methods").length }
    assert_equal services.length, Tokuly.service_names.length
    assert_equal services.length, Tokuly::SERVICE_CLIENTS.length
    assert_equal catalog.fetch("serviceCount"), Tokuly::Generated::SERVICE_COUNT
    assert_equal catalog.fetch("methodCount"), Tokuly::Generated::METHOD_COUNT
  end

  def test_descriptor_sha_matches_catalog
    require "digest"
    actual = Digest::SHA256.hexdigest(
      File.binread(Tokuly::Descriptors::DESCRIPTORS_BIN)
    )
    assert_equal catalog["descriptorSha256"], actual
    assert_equal catalog["descriptorSha256"], Tokuly::Generated::DESCRIPTOR_SHA256
  end

  def test_every_service_has_a_client_class_with_all_methods
    missing = []
    catalog["services"].each do |svc|
      klass = Tokuly::SERVICE_CLIENTS[svc["name"]]
      if klass.nil?
        missing << svc["name"]
        next
      end
      assert_equal svc["name"], klass::SERVICE_NAME, svc["name"]
      svc["methods"].each do |m|
        snake = CoverageTest.snake_case(m["name"])
        unless klass.method_defined?(snake) || klass.private_method_defined?(snake)
          missing << "#{svc["name"]}##{snake}"
        end
        rpc = klass::RPCS[m["name"]]
        assert rpc, "#{svc["name"]}##{m["name"]} metadata"
        assert_equal m["path"], rpc[:path]
        assert_equal m["kind"].to_sym, rpc[:kind]
        assert_equal m["requestType"], rpc[:request_type]
        assert_equal m["responseType"], rpc[:response_type]
      end
    end
    assert_empty missing, "missing clients: #{missing.first(10).inspect}"
  end

  def test_every_request_and_response_type_resolves
    unknown = []
    catalog["services"].each do |svc|
      svc["methods"].each do |m|
        unknown << m["requestType"] unless Tokuly::Descriptors.known_message?(m["requestType"])
        unknown << m["responseType"] unless Tokuly::Descriptors.known_message?(m["responseType"])
      end
    end
    assert_empty unknown.uniq
  end

  def test_streaming_kinds_match_catalog
    expected = catalog["services"].flat_map do |svc|
      svc["methods"].select { |m| m["kind"] == "server_streaming" }
         .map { |m| "#{svc["name"]}/#{m["name"]}" }
    end
    assert_equal 4, expected.length
    actual = []
    Tokuly::SERVICE_CLIENTS.each do |name, klass|
      klass::RPCS.each do |rpc_name, rpc|
        actual << "#{name}/#{rpc_name}" if rpc[:kind] == :server_streaming
      end
    end
    assert_equal expected.sort, actual.sort
  end

  def test_all_generated_clients_instantiate
    client = Tokuly::Client.new(base_url: "http://127.0.0.1:1", access_token: "x")
    Tokuly::SERVICE_CLIENTS.each do |name, klass|
      svc = client.service(name)
      assert_kind_of klass, svc
      assert_kind_of Tokuly::ServiceClient, svc
    end
  end

  def test_client_rejects_blank_base_url
    assert_raises(TypeError) { Tokuly::Client.new(base_url: "") }
    assert_raises(TypeError) { Tokuly::Client.new(base_url: nil) }
  end

  def self.snake_case(name)
    s = name.gsub(/([A-Z]+)([A-Z][a-z])/, '\1_\2')
    s.gsub(/([a-z\d])([A-Z])/, '\1_\2').downcase
  end
end
