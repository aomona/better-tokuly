# Unary example: fetch auth capabilities.
#
# Run with: mix run examples/get_auth_capabilities.exs
#
# This uses an in-process stub adapter so it works without Tokuly
# credentials. Against a real backend, drop `:http_adapter` and set a real
# `:base_url` / `:access_token`.
stub = fn request ->
  IO.puts("-> POST #{request.url}")

  {:ok,
   %{
     status: 200,
     headers: [{"content-type", "application/json"}],
     body:
       Tokuly.Json.encode!(%{
         "capabilities" => %{"passkeysAvailable" => true, "signupEnabled" => true}
       })
   }}
end

client =
  Tokuly.new(
    base_url: "https://api.example.test",
    access_token: "example-token",
    client_platform: "elixir-example",
    http_adapter: stub
  )

alias Tokuly.Services.Identity.V1.AuthService

case AuthService.get_auth_capabilities(client, %{}) do
  {:ok, response} ->
    IO.inspect(response, label: "capabilities")

  {:error, error} ->
    IO.puts("request failed: #{Exception.message(error)}")
    exit({:shutdown, 1})
end
