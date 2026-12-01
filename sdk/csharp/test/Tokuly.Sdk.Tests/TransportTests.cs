using System.Net;
using System.Text;
using System.Text.Json;
using Google.Protobuf;
using Tokuly.Identity.V1;

namespace Tokuly.Sdk.Tests;

/// <summary>Focused transport tests: headers, timeouts, token providers, framing edge cases.</summary>
public sealed class TransportTests
{
    private sealed class StubHandler : HttpMessageHandler
    {
        internal HttpRequestMessage? LastRequest;
        internal byte[]? LastBody;
        private readonly Func<HttpRequestMessage, byte[], HttpResponseMessage> _respond;

        internal StubHandler(Func<HttpRequestMessage, byte[], HttpResponseMessage> respond) => _respond = respond;

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request, CancellationToken cancellationToken)
        {
            LastRequest = request;
            LastBody = request.Content is null
                ? Array.Empty<byte>()
                : await request.Content.ReadAsByteArrayAsync(cancellationToken).ConfigureAwait(false);
            return _respond(request, LastBody);
        }
    }

    private static HttpResponseMessage BinaryResponse(Google.Protobuf.IMessage message) =>
        new(HttpStatusCode.OK)
        {
            Content = new ByteArrayContent(message.ToByteArray())
            {
                Headers = { ContentType = new System.Net.Http.Headers.MediaTypeHeaderValue("application/proto") },
            },
        };

    [Fact]
    public async Task UnaryBinaryRequestUsesProtoCodecAndSendsAuthAndClientHeaders()
    {
        var stub = new StubHandler((_, _) => BinaryResponse(new CheckHandleResponse
        {
            Available = true,
            Normalized = "alice",
        }));
        using var client = new TokulyClient(new TokulyClientOptions
        {
            BaseUrl = "https://api.example.test/",
            AccessToken = "token-123",
            ClientPlatform = "dotnet-test",
            Headers = new Dictionary<string, string> { ["x-app"] = "sdk-test" },
            HttpMessageHandler = stub,
        });

        var response = await client.Identity.AuthService.CheckHandleAsync(new CheckHandleRequest { Handle = "Alice" });

        Assert.True(response.Available);
        Assert.Equal("alice", response.Normalized);
        Assert.Equal("POST", stub.LastRequest!.Method.Method);
        Assert.Equal("/tokuly.identity.v1.AuthService/CheckHandle", stub.LastRequest.RequestUri!.AbsolutePath);
        Assert.Equal("application/proto", stub.LastRequest.Content!.Headers.ContentType!.MediaType);
        Assert.Equal("1", string.Join(",", stub.LastRequest.Headers.GetValues("connect-protocol-version")));
        Assert.Equal("Bearer token-123", stub.LastRequest.Headers.Authorization!.ToString());
        Assert.Equal("dotnet-test", string.Join(",", stub.LastRequest.Headers.GetValues("x-tokuly-client")));
        Assert.Equal("sdk-test", string.Join(",", stub.LastRequest.Headers.GetValues("x-app")));
        Assert.Equal("Alice", CheckHandleRequest.Parser.ParseFrom(stub.LastBody!).Handle);
    }

    [Fact]
    public async Task AccessTokenProviderIsPreferredOverStaticToken()
    {
        var calls = 0;
        var stub = new StubHandler((_, _) => BinaryResponse(new CheckHandleResponse()));
        using var client = new TokulyClient(new TokulyClientOptions
        {
            BaseUrl = "https://api.example.test",
            AccessToken = "static",
            AccessTokenProvider = () =>
            {
                calls++;
                return Task.FromResult<string?>("provided-token");
            },
            HttpMessageHandler = stub,
        });

        await client.Identity.AuthService.CheckHandleAsync(new CheckHandleRequest());
        Assert.Equal(1, calls);
        Assert.Equal("Bearer provided-token", stub.LastRequest!.Headers.Authorization!.ToString());
    }

    [Fact]
    public async Task TimeoutIsSentAsConnectTimeoutHeader()
    {
        var stub = new StubHandler((_, _) => BinaryResponse(new CheckHandleResponse()));
        using var client = new TokulyClient(new TokulyClientOptions
        {
            BaseUrl = "https://api.example.test",
            Timeout = TimeSpan.FromSeconds(5),
            HttpMessageHandler = stub,
        });

        await client.Identity.AuthService.CheckHandleAsync(new CheckHandleRequest());
        Assert.Equal("5000", string.Join(",", stub.LastRequest!.Headers.GetValues("connect-timeout-ms")));
    }

    [Fact]
    public async Task BaseUrlIsRequired()
    {
        await Assert.ThrowsAsync<ArgumentException>(async () =>
        {
            await Task.Yield();
            using var _ = new TokulyClient(new TokulyClientOptions { BaseUrl = "  " });
        });
    }

    [Fact]
    public async Task JsonTransportRoundTripsProtoJson()
    {
        var stub = new StubHandler((req, body) =>
        {
            // Echo check: the request must already be lowerCamelCase protoJSON.
            using var doc = JsonDocument.Parse(Encoding.UTF8.GetString(body));
            Assert.True(doc.RootElement.TryGetProperty("handle", out var _));
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(
                    "{\"available\":true,\"normalized\":\"alice\"}", Encoding.UTF8, "application/json"),
            };
        });
        using var client = new TokulyClient(new TokulyClientOptions
        {
            BaseUrl = "https://api.example.test",
            UseBinaryFormat = false,
            HttpMessageHandler = stub,
        });

        var response = await client.Identity.AuthService.CheckHandleAsync(new CheckHandleRequest { Handle = "Alice" });
        Assert.True(response.Available);
        Assert.Equal("application/json", stub.LastRequest!.Content!.Headers.ContentType!.MediaType);
    }

    [Fact]
    public async Task CallUnaryWithHeadersAsyncExposesResponseHeaders()
    {
        var stub = new StubHandler((_, _) =>
        {
            var response = BinaryResponse(new CheckHandleResponse { Available = true });
            response.Headers.TryAddWithoutValidation("x-tokuly-error", "NONE");
            return response;
        });
        using var client = new TokulyClient(new TokulyClientOptions
        {
            BaseUrl = "https://api.example.test",
            HttpMessageHandler = stub,
        });

        var result = await client.CallUnaryWithHeadersAsync(
            "tokuly.identity.v1.AuthService", "CheckHandle",
            new CheckHandleRequest { Handle = "alice" }, CheckHandleResponse.Parser);
        Assert.True(result.Value.Available);
        Assert.True(result.Headers.ContainsKey("x-tokuly-error"));
    }

    [Fact]
    public async Task EscapeHatchCallsAnyRpcByName()
    {
        var stub = new StubHandler((request, _) =>
        {
            Assert.Equal("/tokuly.identity.v1.AuthService/GetAuthCapabilities", request.RequestUri!.AbsolutePath);
            return BinaryResponse(new GetAuthCapabilitiesResponse
            {
                Capabilities = new AuthCapabilities { PasskeysAvailable = true },
            });
        });
        using var client = new TokulyClient(new TokulyClientOptions
        {
            BaseUrl = "https://api.example.test",
            HttpMessageHandler = stub,
        });

        var response = await client.CallUnaryAsync(
            "tokuly.identity.v1.AuthService", "GetAuthCapabilities",
            new GetAuthCapabilitiesRequest(), GetAuthCapabilitiesResponse.Parser);
        Assert.True(response.Capabilities!.PasskeysAvailable);
    }

    [Fact]
    public async Task MalformedJsonErrorFallsBackToHttpCodeMapping()
    {
        var stub = new StubHandler((_, _) => new HttpResponseMessage(HttpStatusCode.BadGateway)
        {
            Content = new StringContent("<html>oops</html>", Encoding.UTF8, "text/html"),
        });
        using var client = new TokulyClient(new TokulyClientOptions
        {
            BaseUrl = "https://api.example.test",
            HttpMessageHandler = stub,
        });

        var error = await Assert.ThrowsAsync<TokulyException>(async () =>
        {
            await client.Identity.AuthService.CheckHandleAsync(new CheckHandleRequest());
        });
        Assert.Equal(502, error.HttpStatus);
        Assert.Equal(ConnectCode.Unavailable, error.Code);
        Assert.Equal("<html>oops</html>", error.RawBody);
        Assert.Empty(error.Details);
    }

    [Fact]
    public async Task StreamingYieldsMessagesIncrementallyBeforeStreamEnds()
    {
        var firstFrame = ContractMock.Envelope(
            Encoding.UTF8.GetBytes("{\"location\":{\"userId\":\"user-1\"}}"), flags: 0);
        var releaseSecond = new TaskCompletionSource<object?>();
        var stream = new BlockingStream(firstFrame, releaseSecond.Task);
        var stub = new StubHandler((_, _) => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StreamContent(stream)
            {
                Headers =
                {
                    ContentType = new System.Net.Http.Headers.MediaTypeHeaderValue("application/connect+json"),
                },
            },
        });
        using var client = new TokulyClient(new TokulyClientOptions
        {
            BaseUrl = "https://api.example.test",
            UseBinaryFormat = false,
            HttpMessageHandler = stub,
        });

        var received = new List<string>();
        await foreach (var message in client.Geo.LocationService.WatchFriendLocationsAsync(
                           new Tokuly.Geo.V1.WatchFriendLocationsRequest()))
        {
            received.Add(message.Location!.UserId);
            break; // first message arrives before the server sends anything else
        }

        Assert.Equal(new[] { "user-1" }, received);
        releaseSecond.SetResult(null);
        stream.Complete();
    }

    [Fact]
    public async Task ErrorDetailsPreserveUndecodableValues()
    {
        var stub = new StubHandler((_, _) =>
        {
            var response = new HttpResponseMessage((HttpStatusCode)429)
            {
                Content = new StringContent(
                    "{\"code\":\"resource_exhausted\",\"message\":\"slow down\",\"details\":[{\"type\":\"t\",\"value\":\"!!!not-base64!!!\"}]}",
                    Encoding.UTF8, "application/json"),
            };
            return response;
        });
        using var client = new TokulyClient(new TokulyClientOptions
        {
            BaseUrl = "https://api.example.test",
            HttpMessageHandler = stub,
        });

        var error = await Assert.ThrowsAsync<TokulyException>(async () =>
        {
            await client.Identity.AuthService.CheckHandleAsync(new CheckHandleRequest());
        });
        Assert.Equal(ConnectCode.ResourceExhausted, error.Code);
        var detail = Assert.Single(error.Details);
        Assert.Equal("!!!not-base64!!!", detail.Value);
        Assert.Null(detail.ValueBytes);
    }

    /// <summary>Stream serving one frame, then blocking until released, then serving the rest.</summary>
    private sealed class BlockingStream : System.IO.Stream
    {
        private readonly byte[] _first;
        private readonly Task _gate;
        private MemoryStream? _rest;
        private bool _completed;
        private int _firstOffset;

        internal BlockingStream(byte[] first, Task gate)
        {
            _first = first;
            _gate = gate;
        }

        internal void Complete() => _completed = true;

        public override async ValueTask<int> ReadAsync(
            Memory<byte> buffer, CancellationToken cancellationToken = default)
        {
            if (_firstOffset < _first.Length)
            {
                var n = Math.Min(buffer.Length, _first.Length - _firstOffset);
                _first.AsSpan(_firstOffset, n).CopyTo(buffer.Span);
                _firstOffset += n;
                return n;
            }

            await _gate.ConfigureAwait(false);
            _rest ??= new MemoryStream(ContractMock.Envelope(
                Encoding.UTF8.GetBytes("{}"), flags: 2));
            var read = await _rest.ReadAsync(buffer, cancellationToken).ConfigureAwait(false);
            if (read == 0 && _completed)
            {
                return 0;
            }

            return read == 0 ? await ReadAsync(buffer, cancellationToken).ConfigureAwait(false) : read;
        }

        public override int Read(byte[] buffer, int offset, int count) =>
            ReadAsync(new Memory<byte>(buffer, offset, count)).GetAwaiter().GetResult();

        public override bool CanRead => true;
        public override bool CanSeek => false;
        public override bool CanWrite => false;
        public override long Length => throw new NotSupportedException();
        public override long Position { get => throw new NotSupportedException(); set => throw new NotSupportedException(); }
        public override void Flush() { }
        public override long Seek(long offset, System.IO.SeekOrigin origin) => throw new NotSupportedException();
        public override void SetLength(long value) => throw new NotSupportedException();
        public override void Write(byte[] buffer, int offset, int count) => throw new NotSupportedException();
    }
}
