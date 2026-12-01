using Google.Protobuf;
using Tokuly.Sdk.Internal;

namespace Tokuly.Sdk;

/// <summary>
/// Typed Tokuly API client backed by protoc-generated message types and a
/// Connect-protocol HTTP transport.
/// </summary>
/// <example>
/// <code>
/// var client = new TokulyClient(new TokulyClientOptions
/// {
///     BaseUrl = "https://api.tokuly.example",
///     AccessToken = Environment.GetEnvironmentVariable("TOKULY_ACCESS_TOKEN"),
///     ClientPlatform = "my-dotnet-app",
/// });
///
/// var caps = await client.Identity.AuthService.GetAuthCapabilitiesAsync(
///     new Tokuly.Identity.V1.GetAuthCapabilitiesRequest());
///
/// await foreach (var frame in client.Geo.LocationService.WatchFriendLocationsAsync(
///     new Tokuly.Geo.V1.WatchFriendLocationsRequest()))
/// {
///     Console.WriteLine(frame);
/// }
/// </code>
/// </example>
public sealed partial class TokulyClient : IDisposable
{
    private readonly TokulyClientOptions _options;
    private readonly ConnectTransport _transport;
    private readonly string _baseUrl;
    private bool _disposed;

    /// <summary>Creates a client. <see cref="TokulyClientOptions.BaseUrl"/> is required.</summary>
    public TokulyClient(TokulyClientOptions options)
    {
        ArgumentNullException.ThrowIfNull(options);
        if (string.IsNullOrWhiteSpace(options.BaseUrl))
        {
            throw new ArgumentException("BaseUrl is required.", nameof(options));
        }

        _options = options;
        _baseUrl = options.BaseUrl.TrimEnd('/');
        _transport = new ConnectTransport(options);
    }

    /// <summary>The configured base URL without a trailing slash.</summary>
    public string BaseUrl => _baseUrl;

    /// <summary>
    /// Low-level unary escape hatch for any RPC by fully-qualified service and
    /// method name. Generated service clients delegate to this method.
    /// </summary>
    public Task<TResponse> CallUnaryAsync<TRequest, TResponse>(
        string serviceFullName,
        string methodName,
        TRequest request,
        MessageParser<TResponse> responseParser,
        CancellationToken cancellationToken = default)
        where TRequest : IMessage<TRequest>
        where TResponse : IMessage<TResponse>, new()
        => _transport.UnaryAsync("/" + serviceFullName + "/" + methodName, request, responseParser, cancellationToken);

    /// <summary>
    /// Low-level unary escape hatch that also returns the response headers.
    /// </summary>
    public Task<TokulyResult<TResponse>> CallUnaryWithHeadersAsync<TRequest, TResponse>(
        string serviceFullName,
        string methodName,
        TRequest request,
        MessageParser<TResponse> responseParser,
        CancellationToken cancellationToken = default)
        where TRequest : IMessage<TRequest>
        where TResponse : IMessage<TResponse>, new()
        => _transport.UnaryWithHeadersAsync("/" + serviceFullName + "/" + methodName, request, responseParser, cancellationToken);

    /// <summary>Low-level server-streaming escape hatch for any streaming RPC.</summary>
    public IAsyncEnumerable<TResponse> CallServerStreamingAsync<TRequest, TResponse>(
        string serviceFullName,
        string methodName,
        TRequest request,
        MessageParser<TResponse> responseParser,
        CancellationToken cancellationToken = default)
        where TRequest : IMessage<TRequest>
        where TResponse : IMessage<TResponse>, new()
        => _transport.StreamAsync("/" + serviceFullName + "/" + methodName, request, responseParser, cancellationToken);

    /// <inheritdoc/>
    public void Dispose()
    {
        if (_disposed)
        {
            return;
        }

        _disposed = true;
        _transport.Dispose();
    }
}
