ExUnit.start()

defmodule Tokuly.Test.Support do
  @moduledoc false

  @doc """
  Builds an adapter that records requests into an Agent and delegates to
  `handler`. Returns `{adapter, requests_fun}`.
  """
  def mock_adapter(handler) when is_function(handler, 1) do
    {:ok, agent} = Agent.start_link(fn -> [] end)

    adapter = fn request ->
      Agent.update(agent, &[request | &1])
      handler.(request)
    end

    {adapter, fn -> Agent.get(agent, &Enum.reverse/1) end}
  end

  @doc "Builds a `Tokuly.Client` wired to a recording mock adapter."
  def mock_client(handler, opts \\ []) do
    {adapter, requests} = mock_adapter(handler)

    client =
      Tokuly.new(
        Keyword.merge(
          [
            base_url: "https://api.example.test",
            access_token: "contract-token",
            http_adapter: adapter
          ],
          opts
        )
      )

    {client, requests}
  end

  @doc "A canned 200 JSON response."
  def json_ok(body, headers \\ []) do
    {:ok,
     %{
       status: 200,
       headers: [{"content-type", "application/json"} | headers],
       body: Tokuly.Json.encode!(body)
     }}
  end

  @doc "Finds a request by its URL path."
  def find_request(requests, path) do
    Enum.find(requests, fn request -> request_path(request) == path end) ||
      raise "no request recorded for #{path} (got #{inspect(Enum.map(requests, &request_path/1))})"
  end

  @doc "Returns the path portion of a recorded request URL."
  def request_path(%{url: url}), do: URI.parse(url).path

  @doc "Returns the decoded JSON body of a recorded request."
  def request_body(request), do: Tokuly.Json.decode!(request.body)

  @doc "Case-insensitive request header lookup."
  def request_header(request, name) do
    Tokuly.Transport.header_value(request.headers, name)
  end
end
