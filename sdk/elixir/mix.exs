defmodule Tokuly.MixProject do
  use Mix.Project

  @version "0.1.0"
  @descriptor_sha256 "42e2621cf38ffe1ee17df22abe130112efcfddefbd931aa94551f751dbf63f5d"

  def project do
    [
      app: :tokuly,
      version: @version,
      elixir: "~> 1.12",
      start_permanent: Mix.env() == :prod,
      deps: [],
      description: "Tokuly API SDK for Elixir (Tier 2 generated dynamic SDK, Connect protocol)",
      package: package(),
      docs: docs(),
      source_url: "https://github.com/tokuly/tokuly"
    ]
  end

  def application do
    [
      extra_applications: [:logger, :inets, :ssl, :crypto]
    ]
  end

  # NOTE: this SDK intentionally has zero Hex dependencies and talks to the
  # Tokuly API over the Connect JSON protocol with the Erlang/OTP standard
  # library only (:inets/:httpc, :ssl, :crypto).
  defp package do
    [
      name: "tokuly",
      licenses: ["MIT"],
      links: %{"GitHub" => "https://github.com/tokuly/tokuly"},
      files: ~w(lib mix.exs README.md)
    ]
  end

  defp docs do
    [
      main: "readme",
      extras: ["README.md", "README.ja.md"]
    ]
  end

  @doc false
  def descriptor_sha256, do: @descriptor_sha256
end
