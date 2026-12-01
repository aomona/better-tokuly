using System.Net;
using System.Net.Http.Headers;
using System.Runtime.CompilerServices;
using System.Text;
using System.Text.Json;
using Google.Protobuf;

namespace Tokuly.Sdk.Internal;

/// <summary>
/// Connect-protocol HTTP transport. Unary RPCs use "application/proto" by
/// default ("application/json" when <c>UseBinaryFormat</c> is false);
/// server-streaming RPCs use the enveloped "application/connect+proto" /
/// "application/connect+json" framing and are decoded incrementally.
/// </summary>
internal sealed class ConnectTransport : IDisposable
{
    private static readonly JsonFormatter JsonFormatter = JsonFormatter.Default;
    private static readonly JsonParser JsonParser = JsonParser.Default;

    private readonly HttpClient _http;
    private readonly bool _disposeHttpClient;
    private readonly TokulyClientOptions _options;
    private readonly string _baseUrl;
    private bool _disposed;

    internal ConnectTransport(TokulyClientOptions options)
    {
        _options = options;
        _baseUrl = options.BaseUrl.TrimEnd('/');
        if (options.HttpMessageHandler is not null)
        {
            _http = new HttpClient(options.HttpMessageHandler, disposeHandler: false);
            _disposeHttpClient = true;
        }
        else
        {
            _http = new HttpClient(new SocketsHttpHandler
            {
                AutomaticDecompression = DecompressionMethods.All,
            });
            _disposeHttpClient = true;
        }

        _http.Timeout = Timeout.InfiniteTimeSpan;
    }

    internal async Task<TResponse> UnaryAsync<TRequest, TResponse>(
        string path,
        TRequest request,
        MessageParser<TResponse> responseParser,
        CancellationToken cancellationToken)
        where TRequest : IMessage<TRequest>
        where TResponse : IMessage<TResponse>, new()
    {
        var result = await UnaryWithHeadersAsync(path, request, responseParser, cancellationToken)
            .ConfigureAwait(false);
        return result.Value;
    }

    internal async Task<TokulyResult<TResponse>> UnaryWithHeadersAsync<TRequest, TResponse>(
        string path,
        TRequest request,
        MessageParser<TResponse> responseParser,
        CancellationToken cancellationToken)
        where TRequest : IMessage<TRequest>
        where TResponse : IMessage<TResponse>, new()
    {
        var binary = _options.UseBinaryFormat;
        var contentType = binary ? "application/proto" : "application/json";
        using var message = BuildRequestMessage(path, request, contentType, binary);
        using var cts = LinkedTimeoutCts(cancellationToken);
        using var response = await _http.SendAsync(
            message, HttpCompletionOption.ResponseContentRead, cts.Token).ConfigureAwait(false);
        var headers = ReadHeaders(response);
        var body = await response.Content.ReadAsByteArrayAsync(cts.Token).ConfigureAwait(false);
        var responseContentType = response.Content.Headers.ContentType?.MediaType ?? "";

        if (response.IsSuccessStatusCode)
        {
            return new TokulyResult<TResponse>
            {
                Value = ParseUnaryBody(path, responseParser, body, responseContentType, binary),
                Headers = headers,
            };
        }

        throw BuildError(path, response, headers, body, responseContentType);
    }

    internal IAsyncEnumerable<TResponse> StreamAsync<TRequest, TResponse>(
        string path,
        TRequest request,
        MessageParser<TResponse> responseParser,
        CancellationToken cancellationToken)
        where TRequest : IMessage<TRequest>
        where TResponse : IMessage<TResponse>, new()
    {
        return RunStreamAsync(path, request, responseParser, cancellationToken);
    }

    private async IAsyncEnumerable<TResponse> RunStreamAsync<TRequest, TResponse>(
        string path,
        TRequest request,
        MessageParser<TResponse> responseParser,
        [EnumeratorCancellation] CancellationToken cancellationToken)
        where TRequest : IMessage<TRequest>
        where TResponse : IMessage<TResponse>, new()
    {
        var binary = _options.UseBinaryFormat;
        var contentType = binary ? "application/connect+proto" : "application/connect+json";
        var payload = binary
            ? request.ToByteArray()
            : Encoding.UTF8.GetBytes(JsonFormatter.Format(request));
        using var message = BuildBareRequest(path, Frame(payload, flags: 0), contentType);
        using var cts = LinkedTimeoutCts(cancellationToken);
        using var response = await _http.SendAsync(
            message, HttpCompletionOption.ResponseHeadersRead, cts.Token).ConfigureAwait(false);
        var headers = ReadHeaders(response);

        if (!response.IsSuccessStatusCode)
        {
            var body = await response.Content.ReadAsByteArrayAsync(cts.Token).ConfigureAwait(false);
            var responseContentType = response.Content.Headers.ContentType?.MediaType ?? "";
            throw BuildError(path, response, headers, body, responseContentType);
        }

        var streamContentType = response.Content.Headers.ContentType?.MediaType ?? "";
        var responseBinary = streamContentType.StartsWith(
            "application/connect+proto", StringComparison.OrdinalIgnoreCase);
        var responseJson = streamContentType.StartsWith(
            "application/connect+json", StringComparison.OrdinalIgnoreCase);
        if (!responseBinary && !responseJson)
        {
            var raw = await response.Content.ReadAsStringAsync(cts.Token).ConfigureAwait(false);
            throw new TokulyException(
                path, ConnectCode.Unknown,
                $"unexpected streaming content-type '{streamContentType}'",
                (int)response.StatusCode, TokulyException.FindReason(headers),
                Array.Empty<ErrorDetail>(), headers, raw);
        }

#if NET8_0_OR_GREATER
        await using var stream = await response.Content.ReadAsStreamAsync(cts.Token).ConfigureAwait(false);
#else
        using var stream = await response.Content.ReadAsStreamAsync().ConfigureAwait(false);
#endif

        await foreach (var (flags, envelope) in ReadEnvelopesAsync(stream, cts.Token).ConfigureAwait(false))
        {
            if ((flags & 0x02) != 0)
            {
                // End-stream frame: always JSON, even inside binary streams.
                // Success is "{}" (or metadata only); failures carry "error".
                ThrowIfEndStreamError(path, envelope, headers, (int)response.StatusCode);
                yield break;
            }

            if ((flags & 0x01) != 0)
            {
                throw new TokulyException(
                    path, ConnectCode.Unimplemented, "compressed streaming envelopes are not supported",
                    (int)response.StatusCode, TokulyException.FindReason(headers),
                    Array.Empty<ErrorDetail>(), headers, null);
            }

            yield return responseBinary
                ? responseParser.ParseFrom(envelope)
                : ParseJsonMessage(responseParser, envelope);
        }

        throw new TokulyException(
            path, ConnectCode.Unknown, "stream ended without an end-stream frame",
            (int)response.StatusCode, TokulyException.FindReason(headers),
            Array.Empty<ErrorDetail>(), headers, null);
    }

    private HttpRequestMessage BuildRequestMessage<TRequest>(
        string path, TRequest request, string contentType, bool binary)
        where TRequest : IMessage<TRequest>
    {
        byte[] body = binary
            ? request.ToByteArray()
            : Encoding.UTF8.GetBytes(JsonFormatter.Format(request));
        return BuildBareRequest(path, body, contentType);
    }

    private HttpRequestMessage BuildBareRequest(string path, byte[] body, string contentType)
    {
        var message = new HttpRequestMessage(HttpMethod.Post, _baseUrl + path);
        message.Headers.TryAddWithoutValidation("connect-protocol-version", "1");
        message.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue(contentType));
        var token = _options.ResolveAccessTokenAsync().GetAwaiter().GetResult();
        if (!string.IsNullOrEmpty(token))
        {
            message.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        }

        if (!string.IsNullOrEmpty(_options.ClientPlatform))
        {
            message.Headers.TryAddWithoutValidation("x-tokuly-client", _options.ClientPlatform);
        }

        if (_options.Timeout is { } timeout)
        {
            message.Headers.TryAddWithoutValidation(
                "connect-timeout-ms", Convert.ToInt64(timeout.TotalMilliseconds).ToString());
        }

        if (_options.Headers is not null)
        {
            foreach (var (name, value) in _options.Headers)
            {
                message.Headers.TryAddWithoutValidation(name, value);
            }
        }

        message.Content = new ByteArrayContent(body);
        message.Content.Headers.ContentType = new MediaTypeHeaderValue(contentType);
        return message;
    }

    private CancellationTokenSource LinkedTimeoutCts(CancellationToken cancellationToken)
    {
        if (_options.Timeout is { } timeout)
        {
            var cts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
            cts.CancelAfter(timeout);
            return cts;
        }

        return CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
    }

    private static TResponse ParseUnaryBody<TResponse>(
        string path, MessageParser<TResponse> parser, byte[] body, string contentType, bool binaryRequest)
        where TResponse : IMessage<TResponse>, new()
    {
        if (body.Length == 0)
        {
            return parser.ParseFrom(Array.Empty<byte>());
        }

        if (contentType.StartsWith("application/json", StringComparison.OrdinalIgnoreCase) || !binaryRequest)
        {
            return ParseJsonMessage(parser, body);
        }

        if (contentType.StartsWith("application/proto", StringComparison.OrdinalIgnoreCase))
        {
            return parser.ParseFrom(body);
        }

        throw new TokulyException(
            path, ConnectCode.Unknown, $"unexpected response content-type '{contentType}'",
            200, null, Array.Empty<ErrorDetail>(),
            new Dictionary<string, string[]>(StringComparer.OrdinalIgnoreCase),
            Encoding.UTF8.GetString(body));
    }

    private static TResponse ParseJsonMessage<TResponse>(MessageParser<TResponse> parser, byte[] body)
        where TResponse : IMessage<TResponse>, new()
    {
        return JsonParser.Parse<TResponse>(Encoding.UTF8.GetString(body));
    }

    private static TokulyException BuildError(
        string path,
        HttpResponseMessage response,
        IReadOnlyDictionary<string, string[]> headers,
        byte[] body,
        string contentType)
    {
        var status = (int)response.StatusCode;
        if (body.Length != 0 && contentType.StartsWith("application/json", StringComparison.OrdinalIgnoreCase))
        {
            try
            {
                using var doc = JsonDocument.Parse(body);
                var root = doc.RootElement;
                var codeName = root.TryGetProperty("code", out var c) && c.ValueKind == JsonValueKind.String
                    ? c.GetString()
                    : null;
                var messageText = root.TryGetProperty("message", out var m) && m.ValueKind == JsonValueKind.String
                    ? m.GetString() ?? ""
                    : "";
                var details = new List<ErrorDetail>();
                if (root.TryGetProperty("details", out var d) && d.ValueKind == JsonValueKind.Array)
                {
                    foreach (var item in d.EnumerateArray())
                    {
                        if (item.ValueKind == JsonValueKind.Object)
                        {
                            details.Add(TokulyException.ParseDetail(item));
                        }
                    }
                }

                return new TokulyException(
                    path,
                    codeName is null ? ConnectCodeExtensions.FromHttpStatus(status) : ConnectCodeExtensions.ParseConnectCode(codeName),
                    string.IsNullOrEmpty(messageText) ? $"HTTP {status}" : messageText,
                    status,
                    TokulyException.FindReason(headers),
                    details,
                    headers,
                    null);
            }
            catch (JsonException)
            {
                // Fall through to the raw-body error below.
            }
        }

        var raw = body.Length == 0 ? "" : Encoding.UTF8.GetString(body);
        return new TokulyException(
            path,
            ConnectCodeExtensions.FromHttpStatus(status),
            string.IsNullOrEmpty(raw) ? $"HTTP {status}" : raw,
            status,
            TokulyException.FindReason(headers),
            Array.Empty<ErrorDetail>(),
            headers,
            raw);
    }

    private static void ThrowIfEndStreamError(
        string path, byte[] payload, IReadOnlyDictionary<string, string[]> headers, int httpStatus)
    {
        using var doc = JsonDocument.Parse(payload);
        var root = doc.RootElement;
        var merged = MergeHeaders(headers, ExtractMetadata(root));
        if (root.TryGetProperty("error", out var error) && error.ValueKind == JsonValueKind.Object)
        {
            var hasCode = error.TryGetProperty("code", out var codeProp)
                && codeProp.ValueKind == JsonValueKind.String;
            if (hasCode)
            {
                var codeName = codeProp.GetString();
                var messageText = error.TryGetProperty("message", out var m)
                    && m.ValueKind == JsonValueKind.String ? m.GetString() ?? "" : "";
                var details = new List<ErrorDetail>();
                if (error.TryGetProperty("details", out var d) && d.ValueKind == JsonValueKind.Array)
                {
                    foreach (var item in d.EnumerateArray())
                    {
                        if (item.ValueKind == JsonValueKind.Object)
                        {
                            details.Add(TokulyException.ParseDetail(item));
                        }
                    }
                }

                throw new TokulyException(
                    path,
                    ConnectCodeExtensions.ParseConnectCode(codeName),
                    string.IsNullOrEmpty(messageText) ? codeName ?? "error" : messageText,
                    httpStatus,
                    TokulyException.FindReason(merged),
                    details,
                    merged,
                    null);
            }
        }
        // Success end frame ("{}" or metadata only): nothing to throw.
    }

    private static IReadOnlyDictionary<string, string[]> ExtractMetadata(JsonElement root)
    {
        var result = new Dictionary<string, string[]>(StringComparer.OrdinalIgnoreCase);
        if (root.TryGetProperty("metadata", out var metadata) && metadata.ValueKind == JsonValueKind.Object)
        {
            foreach (var property in metadata.EnumerateObject())
            {
                if (property.Value.ValueKind == JsonValueKind.Array)
                {
                    var values = new List<string>();
                    foreach (var item in property.Value.EnumerateArray())
                    {
                        if (item.ValueKind == JsonValueKind.String)
                        {
                            values.Add(item.GetString() ?? "");
                        }
                    }

                    result[property.Name] = values.ToArray();
                }
            }
        }

        return result;
    }

    private static IReadOnlyDictionary<string, string[]> MergeHeaders(
        IReadOnlyDictionary<string, string[]> headers, IReadOnlyDictionary<string, string[]> extra)
    {
        if (extra.Count == 0)
        {
            return headers;
        }

        var merged = new Dictionary<string, string[]>(headers, StringComparer.OrdinalIgnoreCase);
        foreach (var (key, values) in extra)
        {
            merged[key] = merged.TryGetValue(key, out var existing)
                ? existing.Concat(values).ToArray()
                : values;
        }

        return merged;
    }

    private static IReadOnlyDictionary<string, string[]> ReadHeaders(HttpResponseMessage response)
    {
        var headers = new Dictionary<string, string[]>(StringComparer.OrdinalIgnoreCase);
        foreach (var header in response.Headers)
        {
            headers[header.Key] = header.Value.ToArray();
        }

        foreach (var header in response.Content.Headers)
        {
            if (headers.TryGetValue(header.Key, out var existing))
            {
                headers[header.Key] = existing.Concat(header.Value).ToArray();
            }
            else
            {
                headers[header.Key] = header.Value.ToArray();
            }
        }

        return headers;
    }

    internal static byte[] Frame(byte[] payload, byte flags)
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

    private static async IAsyncEnumerable<(byte Flags, byte[] Payload)> ReadEnvelopesAsync(
        Stream stream,
        [EnumeratorCancellation] CancellationToken cancellationToken)
    {
        var header = new byte[5];
        while (true)
        {
            var read = await ReadExactAsync(stream, header, cancellationToken).ConfigureAwait(false);
            if (read < 5)
            {
                throw new TokulyException(
                    "stream", ConnectCode.Unknown, "stream ended without an end-stream frame",
                    200, null, Array.Empty<ErrorDetail>(),
                    new Dictionary<string, string[]>(StringComparer.OrdinalIgnoreCase), null);
            }

            var flags = header[0];
            var length = (header[1] << 24) | (header[2] << 16) | (header[3] << 8) | header[4];

            var payload = new byte[length];
            var payloadRead = await ReadExactAsync(stream, payload, cancellationToken).ConfigureAwait(false);
            if (payloadRead < length)
            {
                throw new TokulyException(
                    "stream", ConnectCode.Unknown, "truncated streaming envelope payload",
                    200, null, Array.Empty<ErrorDetail>(),
                    new Dictionary<string, string[]>(StringComparer.OrdinalIgnoreCase), null);
            }

            yield return (flags, payload);
        }
    }

    private static async Task<int> ReadExactAsync(Stream stream, byte[] buffer, CancellationToken cancellationToken)
    {
        var total = 0;
        while (total < buffer.Length)
        {
            var read = await stream.ReadAsync(buffer.AsMemory(total), cancellationToken).ConfigureAwait(false);
            if (read == 0)
            {
                break;
            }

            total += read;
        }

        return total;
    }

    public void Dispose()
    {
        if (_disposed)
        {
            return;
        }

        _disposed = true;
        if (_disposeHttpClient)
        {
            _http.Dispose();
        }
    }
}
