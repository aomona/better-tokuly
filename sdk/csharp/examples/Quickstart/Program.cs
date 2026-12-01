using System.Net;
using System.Text;
using Tokuly.Geo.V1;
using Tokuly.Identity.V1;
using Tokuly.Sdk;

// ---------------------------------------------------------------------------
// Tokuly .NET SDK quickstart.
//
// Runs fully offline against an in-process stub so `dotnet run` needs no
// server or credentials. To talk to a real backend instead, replace the
// options below with:
//
//   using var client = new TokulyClient(new TokulyClientOptions
//   {
//       BaseUrl = Environment.GetEnvironmentVariable("TOKULY_BASE_URL")
//           ?? "https://api.tokuly.example",
//       AccessToken = Environment.GetEnvironmentVariable("TOKULY_ACCESS_TOKEN"),
//       ClientPlatform = "quickstart",
//   });
// ---------------------------------------------------------------------------

using var client = new TokulyClient(new TokulyClientOptions
{
    BaseUrl = "https://api.tokuly.example",
    AccessToken = "demo-token",
    ClientPlatform = "quickstart",
    HttpMessageHandler = new DemoHandler(),
});

// 1. Unary RPC through a generated, fully typed service client.
var caps = await client.Identity.AuthService.GetAuthCapabilitiesAsync(new GetAuthCapabilitiesRequest());
Console.WriteLine($"passkeys available: {caps.Capabilities?.PasskeysAvailable}");

// 2. Another domain: the response type is a generated protobuf message.
var check = await client.Identity.AuthService.CheckHandleAsync(new CheckHandleRequest { Handle = "alice" });
Console.WriteLine($"handle available: {check.Available} (normalized: {check.Normalized})");

// 3. Server streaming: messages arrive incrementally via IAsyncEnumerable.
await foreach (var frame in client.Geo.LocationService.WatchFriendLocationsAsync(
                   new WatchFriendLocationsRequest()))
{
    Console.WriteLine($"friend location update: {frame.Location?.UserId}");
}

// 4. Errors arrive as TokulyException with code, HTTP status, reason and headers.
try
{
    await client.Identity.AuthService.CheckHandleAsync(new CheckHandleRequest { Handle = "taken" });
}
catch (TokulyException ex) when (ex.Code == ConnectCode.AlreadyExists)
{
    Console.WriteLine($"expected error: {ex.Code.ToWireName()} reason={ex.Reason} http={ex.HttpStatus}");
}

/// <summary>Minimal in-process Connect stub so the example runs without a server.</summary>
internal sealed class DemoHandler : HttpMessageHandler
{
    protected override async Task<HttpResponseMessage> SendAsync(
        HttpRequestMessage request, CancellationToken cancellationToken)
    {
        var path = request.RequestUri!.AbsolutePath;
        if (path == "/tokuly.identity.v1.AuthService/CheckHandle")
        {
            var body = await request.Content!.ReadAsStringAsync(cancellationToken);
            if (body.Contains("taken", StringComparison.Ordinal))
            {
                var conflict = new HttpResponseMessage(HttpStatusCode.Conflict)
                {
                    Content = new StringContent(
                        """{"code":"already_exists","message":"handle taken"}""",
                        Encoding.UTF8, "application/json"),
                };
                conflict.Headers.TryAddWithoutValidation("x-tokuly-error", "HANDLE_TAKEN");
                return conflict;
            }

            return Json("""{"available":true,"normalized":"alice"}""");
        }

        return path switch
        {
            "/tokuly.identity.v1.AuthService/GetAuthCapabilities" => Json(
                """{"capabilities":{"passkeysAvailable":true}}"""),
            "/tokuly.geo.v1.LocationService/WatchFriendLocations" => Stream(
                """{"location":{"userId":"user-1"}}""",
                """{"location":{"userId":"user-2"}}"""),
            _ => new HttpResponseMessage(HttpStatusCode.NotFound)
            {
                Content = new StringContent(
                    """{"code":"unimplemented","message":"unknown path"}""",
                    Encoding.UTF8, "application/json"),
            },
        };

        static HttpResponseMessage Json(string body) => new(HttpStatusCode.OK)
        {
            Content = new StringContent(body, Encoding.UTF8, "application/json"),
        };

        static HttpResponseMessage Stream(params string[] messages)
        {
            var bytes = messages
                .Select(m => Frame(Encoding.UTF8.GetBytes(m), flags: 0))
                .Append(Frame(Encoding.UTF8.GetBytes("{}"), flags: 2))
                .SelectMany(b => b)
                .ToArray();
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new ByteArrayContent(bytes)
                {
                    Headers =
                    {
                        ContentType = new System.Net.Http.Headers.MediaTypeHeaderValue(
                            "application/connect+json"),
                    },
                },
            };
        }

        static byte[] Frame(byte[] payload, byte flags)
        {
            var framed = new byte[5 + payload.Length];
            framed[0] = flags;
            framed[1] = (byte)((payload.Length >> 24) & 0xFF);
            framed[2] = (byte)((payload.Length >> 16) & 0xFF);
            framed[3] = (byte)((payload.Length >> 8) & 0xFF);
            framed[4] = (byte)(payload.Length & 0xFF);
            Buffer.BlockCopy(payload, 0, framed, 5, payload.Length);
            return framed;
        }
    }
}
