using System.Text.Json;

namespace Tokuly.Sdk;

/// <summary>
/// A single entry of a Connect error <c>details</c> array.
/// The wire form is <c>{"type": "...", "value": "&lt;base64 binary protobuf&gt;"}</c>,
/// but values that are not valid base64 are still preserved verbatim in
/// <see cref="Value"/> (with <see cref="ValueBytes"/> left null) so that
/// malformed error payloads never lose information.
/// </summary>
public sealed class ErrorDetail
{
    /// <summary>Fully-qualified protobuf message name, e.g. "google.rpc.RetryInfo".</summary>
    public string Type { get; init; } = "";

    /// <summary>The raw <c>value</c> member as sent on the wire, if any.</summary>
    public string? Value { get; init; }

    /// <summary>
    /// The base64-decoded <c>value</c> bytes when decoding succeeds (standard or
    /// URL-safe alphabet, padded or unpadded); otherwise null.
    /// </summary>
    public byte[]? ValueBytes { get; init; }

    /// <summary>The optional human-readable <c>debug</c> member, preserved as JSON text.</summary>
    public string? DebugJson { get; init; }
}

/// <summary>
/// The exception thrown for every failed Tokuly RPC: Connect JSON errors and
/// non-JSON gateway/proxy errors alike. It preserves the HTTP status, the
/// Connect <c>code</c>/<c>message</c>/<c>details</c>, all response headers and
/// trailers (including <c>x-tokuly-error</c>), and the raw body for non-JSON errors.
/// </summary>
public sealed class TokulyException : Exception
{
    /// <summary>Connect procedure path, e.g. "/tokuly.identity.v1.AuthService/CheckHandle".</summary>
    public string Path { get; }

    /// <summary>Connect error code.</summary>
    public ConnectCode Code { get; }

    /// <summary>HTTP status code of the failure.</summary>
    public int HttpStatus { get; }

    /// <summary>
    /// Machine-readable Tokuly reason from the <c>x-tokuly-error</c> response
    /// header (or trailer), e.g. "RATE_LIMITED". Null when absent.
    /// </summary>
    public string? Reason { get; }

    /// <summary>Structured Connect error details. Empty when the server sent none.</summary>
    public IReadOnlyList<ErrorDetail> Details { get; }

    /// <summary>
    /// Response headers and, for streaming calls, end-stream trailer metadata,
    /// merged with case-insensitive keys. Values keep every occurrence.
    /// </summary>
    public IReadOnlyDictionary<string, string[]> Headers { get; }

    /// <summary>
    /// Raw response body text for non-JSON error bodies (e.g. proxy HTML or
    /// "bad gateway"). Null for Connect JSON errors and empty bodies.
    /// </summary>
    public string? RawBody { get; }

    internal TokulyException(
        string path,
        ConnectCode code,
        string message,
        int httpStatus,
        string? reason,
        IReadOnlyList<ErrorDetail> details,
        IReadOnlyDictionary<string, string[]> headers,
        string? rawBody)
        : base(FormatMessage(path, code, message, httpStatus, reason))
    {
        Path = path;
        Code = code;
        HttpStatus = httpStatus;
        Reason = reason;
        Details = details;
        Headers = headers;
        RawBody = rawBody;
    }

    private static string FormatMessage(string path, ConnectCode code, string message, int httpStatus, string? reason)
    {
        var text = $"Tokuly call {path} failed with {code.ToWireName()} (HTTP {httpStatus}): {message}";
        return reason is null ? text : $"{text} [reason: {reason}]";
    }

    internal static string? FindReason(IReadOnlyDictionary<string, string[]> headers)
    {
        foreach (var (key, values) in headers)
        {
            if (string.Equals(key, "x-tokuly-error", StringComparison.OrdinalIgnoreCase))
            {
                return values.FirstOrDefault(v => !string.IsNullOrEmpty(v));
            }
        }

        return null;
    }

    internal static ErrorDetail ParseDetail(JsonElement element)
    {
        var type = element.TryGetProperty("type", out var t) && t.ValueKind == JsonValueKind.String
            ? t.GetString() ?? ""
            : "";
        string? value = element.TryGetProperty("value", out var v) && v.ValueKind == JsonValueKind.String
            ? v.GetString()
            : null;
        string? debug = element.TryGetProperty("debug", out var d) ? d.GetRawText() : null;
        return new ErrorDetail
        {
            Type = type,
            Value = value,
            ValueBytes = TryDecodeBase64Flexible(value),
            DebugJson = debug,
        };
    }

    internal static byte[]? TryDecodeBase64Flexible(string? value)
    {
        if (string.IsNullOrEmpty(value))
        {
            return null;
        }

        var normalized = value.Replace('-', '+').Replace('_', '/');
        var padding = normalized.Length % 4;
        if (padding == 1)
        {
            return null;
        }

        if (padding != 0)
        {
            normalized += new string('=', 4 - padding);
        }

        try
        {
            return Convert.FromBase64String(normalized);
        }
        catch (FormatException)
        {
            return null;
        }
    }
}

/// <summary>
/// A successful unary response together with its response headers.
/// Used by the low-level escape hatch
/// (<see cref="TokulyClient.CallUnaryWithHeadersAsync{TRequest,TResponse}"/>);
/// generated service clients return the message directly for ergonomics.
/// </summary>
/// <typeparam name="T">The protobuf response message type.</typeparam>
public sealed class TokulyResult<T>
{
    /// <summary>The decoded protobuf response message.</summary>
    public required T Value { get; init; }

    /// <summary>Response headers with case-insensitive keys.</summary>
    public required IReadOnlyDictionary<string, string[]> Headers { get; init; }
}
