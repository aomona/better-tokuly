# frozen_string_literal: true

require_relative "lib/tokuly/version"

Gem::Specification.new do |spec|
  spec.name = "tokuly"
  spec.version = Tokuly::VERSION
  spec.authors = ["Tokuly"]
  spec.summary = "Typed Ruby SDK for the Tokuly Connect API"
  spec.description = "Tier 1 typed Ruby client for the Tokuly API: 123 services / 1155 RPCs " \
                     "backed by google-protobuf message classes, Connect unary + server-streaming transport."
  spec.homepage = "https://github.com/tokuly/tokuly"
  spec.license = "MIT"
  spec.required_ruby_version = ">= 3.0"

  spec.files = Dir["lib/**/*.rb", "lib/**/*.bin", "codegen/**/*.rb",
                   "examples/**/*.rb", "test/**/*.rb",
                   "README.md", "README.ja.md", "Rakefile"]
  spec.require_paths = ["lib"]

  spec.add_dependency "google-protobuf", ">= 3.24", "< 5"

  spec.add_development_dependency "minitest", "~> 5.0"
  spec.add_development_dependency "rake", ">= 13"
end
