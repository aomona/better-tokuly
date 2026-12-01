# Server-streaming example: watch friend locations.
#
# Run with: mix run examples/watch_friend_locations.exs
#
# The stub adapter returns two data frames followed by a clean end frame,
# exercising the same Connect `application/connect+json` framing the real
# transport uses.
frames =
  Tokuly.Stream.encode_frame(Tokuly.Json.encode!(%{"location" => %{"userId" => "user-1"}})) <>
    Tokuly.Stream.encode_frame(Tokuly.Json.encode!(%{"location" => %{"userId" => "user-2"}})) <>
    Tokuly.Stream.encode_frame(Tokuly.Json.encode!(%{}), true)

stub = fn request ->
  IO.puts(
    "-> POST #{request.url} (#{List.keyfind(request.headers, "content-type", 0) |> elem(1)})"
  )

  {:ok, %{status: 200, headers: [{"content-type", "application/connect+json"}], body: frames}}
end

client = Tokuly.new(base_url: "https://api.example.test", http_adapter: stub)

alias Tokuly.Services.Geo.V1.LocationService

case LocationService.watch_friend_locations(client, %{}) do
  {:ok, locations} ->
    Enum.each(locations, fn message -> IO.inspect(message, label: "location") end)

  {:error, error} ->
    IO.puts("request failed: #{Exception.message(error)}")
    exit({:shutdown, 1})
end
