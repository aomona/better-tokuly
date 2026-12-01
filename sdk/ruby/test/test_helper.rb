# frozen_string_literal: true

$stdout.sync = true
$stderr.sync = true
$LOAD_PATH.unshift File.expand_path("../lib", __dir__)
require "tokuly"
require "minitest/autorun"
require_relative "support/contract_mock"
