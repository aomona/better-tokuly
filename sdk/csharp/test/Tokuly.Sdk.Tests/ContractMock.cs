using System.Net;
using System.Text;
using System.Text.Json;
using Google.Protobuf;

namespace Tokuly.Sdk.Tests;

/// <summary>In-process Connect mock driven by sdk/contract/cases.json. No network, no credentials.</summary>
internal sealed class ContractMock : HttpMessageHandler
{
    internal sealed record CapturedRequest(
        string Method, string Path, Dictionary<string, string> Headers, byte[] Body, string ContentType);

    internal CapturedRequest? LastRequest { get; private set; }

    private readonly bool _binary;

    internal ContractMock(bool binary) => _binary = binary;

    protected override async Task<HttpResponseMessage> SendAsync(
        HttpRequestMessage request, CancellationToken cancellationToken)
    {
        var body = request.Content is null
            ? Array.Empty<byte>()
            : await request.Content.ReadAsByteArrayAsync(cancellationToken).ConfigureAwait(false);
        var headers = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        foreach (var header in request.Headers)
        {
            headers[header.Key] = string.Join(",", header.Value);
        }

        foreach (var header in request.Content?.Headers ?? Enumerable.Empty<KeyValuePair<string, IEnumerable<string>>>())
        {
            headers[header.Key] = string.Join(",", header.Value);
        }

        var path = request.RequestUri!.AbsolutePath;
        var contentType = request.Content?.Headers.ContentType?.MediaType ?? "";
        LastRequest = new CapturedRequest(request.Method.Method, path, headers, body, contentType);

        JsonElement? match = null;
        foreach (var candidate in Contract.CasesById.Values)
        {
            if (candidate.GetProperty("request").GetProperty("path").GetString() == path)
            {
                match = candidate;
                break;
            }
        }

        var entry = match ?? throw new InvalidOperationException($"no contract case for path {path}");

        VerifyRequest(entry, path, headers, contentType, body);
        return BuildResponse(entry);
    }

    private void VerifyRequest(
        JsonElement entry, string path, Dictionary<string, string> headers, string contentType, byte[] body)
    {
        var expect = entry.GetProperty("expect");
        var kind = expect.GetProperty("kind").GetString();
        var isStream = kind is "stream" or "streamError";

        Xunit.Assert.Equal("POST", LastRequest?.Method);
        var expectedContentType = isStream
            ? (_binary ? "application/connect+proto" : "application/connect+json")
            : (_binary ? "application/proto" : "application/json");
        Xunit.Assert.Equal(expectedContentType, contentType);
        Xunit.Assert.True(headers.TryGetValue("connect-protocol-version", out var version) && version == "1");

        if (expect.TryGetProperty("requiredRequestHeaders", out var required))
        {
            foreach (var property in required.EnumerateObject())
            {
                if (property.NameEquals("content-type"))
                {
                    // The shared vectors pin the JSON codec; only enforce in JSON mode.
                    if (!_binary)
                    {
                        Xunit.Assert.Equal(property.Value.GetString(), contentType);
                    }

                    continue;
                }

                Xunit.Assert.True(headers.TryGetValue(property.Name, out var actual),
                    $"missing required header {property.Name} for {path}");
                Xunit.Assert.Equal(property.Value.GetString(), actual);
            }
        }

        var requestBody = entry.GetProperty("request").GetProperty("body").GetRawText();
        var method = Contract.MethodsByFullName[
            entry.GetProperty("request").GetProperty("service").GetString() + "/"
            + entry.GetProperty("request").GetProperty("method").GetString()];
        var requestType = Contract.MessageType(method.GetProperty("requestType").GetString()!);

        string payloadJson;
        if (isStream)
        {
            Xunit.Assert.True(body.Length >= 5, "streaming request must be a single envelope");
            Xunit.Assert.Equal(0, body[0]);
            var length = (body[1] << 24) | (body[2] << 16) | (body[3] << 8) | body[4];
            Xunit.Assert.Equal(body.Length - 5, length);
            var payload = body[5..];
            payloadJson = _binary
                ? Contract.ToProtoJson(Contract.ParseBinary(requestType, payload))
                : Encoding.UTF8.GetString(payload);
        }
        else if (_binary)
        {
            payloadJson = Contract.ToProtoJson(Contract.ParseBinary(requestType, body));
        }
        else
        {
            payloadJson = Encoding.UTF8.GetString(body);
        }

        Contract.AssertWireJsonMatches(requestType, requestBody, payloadJson);
    }

    private HttpResponseMessage BuildResponse(JsonElement entry)
    {
        var response = entry.GetProperty("response");
        var status = response.GetProperty("status").GetInt32();
        var message = new HttpResponseMessage((HttpStatusCode)status);
        var expectKind = entry.GetProperty("expect").GetProperty("kind").GetString();

        foreach (var header in response.GetProperty("headers").EnumerateObject())
        {
            if (header.NameEquals("content-type"))
            {
                continue;
            }

            message.Headers.TryAddWithoutValidation(header.Name, header.Value.GetString());
        }

        if (expectKind is "stream" or "streamError")
        {
            var stream = response.GetProperty("stream");
            var method = Contract.MethodsByFullName[
                entry.GetProperty("request").GetProperty("service").GetString() + "/"
                + entry.GetProperty("request").GetProperty("method").GetString()];
            var responseType = Contract.MessageType(method.GetProperty("responseType").GetString()!);
            var frames = new List<byte>();
            foreach (var item in stream.GetProperty("messages").EnumerateArray())
            {
                var payload = _binary
                    ? Contract.ParseJson(responseType, item.GetRawText()).ToByteArray()
                    : Encoding.UTF8.GetBytes(item.GetRawText());
                frames.AddRange(Envelope(payload, flags: 0));
            }

            var endJson = stream.GetProperty("end").GetRawText();
            frames.AddRange(Envelope(Encoding.UTF8.GetBytes(endJson), flags: 2));
            var bytes = frames.ToArray();
            message.Content = new StreamContent(new ChunkedStream(bytes, maxChunkSize: 3));
            message.Content.Headers.ContentType =
                new System.Net.Http.Headers.MediaTypeHeaderValue(
                    _binary ? "application/connect+proto" : "application/connect+json");
            return message;
        }

        if (response.TryGetProperty("bodyText", out var bodyText))
        {
            message.Content = new StringContent(bodyText.GetString()!, Encoding.UTF8, "text/plain");
            return message;
        }

        var bodyJson = response.GetProperty("body").GetRawText();
        if (_binary && expectKind == "success")
        {
            var method = Contract.MethodsByFullName[
                entry.GetProperty("request").GetProperty("service").GetString() + "/"
                + entry.GetProperty("request").GetProperty("method").GetString()];
            var responseType = Contract.MessageType(method.GetProperty("responseType").GetString()!);
            message.Content = new ByteArrayContent(Contract.ParseJson(responseType, bodyJson).ToByteArray());
            message.Content.Headers.ContentType =
                new System.Net.Http.Headers.MediaTypeHeaderValue("application/proto");
        }
        else
        {
            message.Content = new StringContent(bodyJson, Encoding.UTF8, "application/json");
        }

        return message;
    }

    internal static byte[] Envelope(byte[] payload, byte flags)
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

    /// <summary>Stream that never returns more than a few bytes per read, proving incremental decoding.</summary>
    private sealed class ChunkedStream : MemoryStream
    {
        private readonly int _maxChunkSize;

        internal ChunkedStream(byte[] buffer, int maxChunkSize)
            : base(buffer, writable: false) => _maxChunkSize = maxChunkSize;

        public override int Read(byte[] buffer, int offset, int count) =>
            base.Read(buffer, offset, Math.Min(count, _maxChunkSize));

        public override async Task<int> ReadAsync(
            byte[] buffer, int offset, int count, CancellationToken cancellationToken)
        {
            await Task.Yield();
            return Read(buffer, offset, count);
        }

        public override ValueTask<int> ReadAsync(
            Memory<byte> buffer, CancellationToken cancellationToken = default)
        {
            var rented = new byte[Math.Min(buffer.Length, _maxChunkSize)];
            var read = Read(rented, 0, rented.Length);
            rented.AsSpan(0, read).CopyTo(buffer.Span);
            return new ValueTask<int>(read);
        }
    }
}
