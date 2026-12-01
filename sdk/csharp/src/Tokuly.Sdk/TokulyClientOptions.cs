namespace Tokuly.Sdk;

/// <summary>Provides the current access token. Called before every RPC.</summary>
/// <returns>The bearer token, or null for anonymous calls.</returns>
public delegate Task<string?> AccessTokenProvider();

/// <summary>Configuration for <see cref="TokulyClient"/>.</summary>
public sealed class TokulyClientOptions
{
    /// <summary>Base URL of the Tokuly API, e.g. "https://api.tokuly.example". Required.</summary>
    public required string BaseUrl { get; init; }

    /// <summary>Static bearer token sent as "Authorization: Bearer".</summary>
    public string? AccessToken { get; init; }

    /// <summary>
    /// Token provider called before each RPC. Takes precedence over
    /// <see cref="AccessToken"/> when both are set.
    /// </summary>
    public AccessTokenProvider? AccessTokenProvider { get; init; }

    /// <summary>
    /// Default per-call deadline. Sent as the "connect-timeout-ms" header and
    /// enforced client-side. Null means no deadline (not recommended for
    /// user-facing calls).
    /// </summary>
    public TimeSpan? Timeout { get; init; }

    /// <summary>Value sent as the "x-tokuly-client" header, e.g. your app name.</summary>
    public string? ClientPlatform { get; init; }

    /// <summary>Extra headers added to every request.</summary>
    public IDictionary<string, string>? Headers { get; init; }

    /// <summary>
    /// Use Connect binary protobuf framing (content-type "application/proto",
    /// streaming "application/connect+proto"). Defaults to true.
    /// Set to false for the Connect JSON transport (useful when debugging).
    /// </summary>
    public bool UseBinaryFormat { get; init; } = true;

    /// <summary>
    /// Custom <see cref="HttpMessageHandler"/> (proxy, test doubles, ...).
    /// The client never disposes a user-provided handler.
    /// </summary>
    public HttpMessageHandler? HttpMessageHandler { get; init; }

    internal async Task<string?> ResolveAccessTokenAsync()
    {
        if (AccessTokenProvider is not null)
        {
            return await AccessTokenProvider().ConfigureAwait(false);
        }

        return string.IsNullOrEmpty(AccessToken) ? null : AccessToken;
    }
}
