using Google.Protobuf;

namespace Tokuly.Sdk.Tests;

/// <summary>
/// Language-neutral contract vectors (sdk/contract/cases.json) executed against
/// the real generated typed clients. Every case runs in both Connect binary
/// and Connect JSON modes. No network access and no Tokuly credentials needed.
/// </summary>
public sealed class ContractTests
{
    public static IEnumerable<object[]> UnaryCases() =>
        from id in CaseIds("success", "error")
        from binary in new[] { true, false }
        select new object[] { id, binary };

    public static IEnumerable<object[]> StreamCases() =>
        from id in CaseIds("stream", "streamError")
        from binary in new[] { true, false }
        select new object[] { id, binary };

    private static IEnumerable<string> CaseIds(params string[] kinds) =>
        Contract.CasesById.Values
            .Where(c => kinds.Contains(c.GetProperty("expect").GetProperty("kind").GetString()))
            .Select(c => c.GetProperty("id").GetString()!)
            .OrderBy(id => id);

    private static TokulyClient CreateClient(ContractMock mock, bool binary) =>
        new(new TokulyClientOptions
        {
            BaseUrl = "https://api.example.test/",
            AccessToken = "contract-token",
            ClientPlatform = "csharp-contract-test",
            HttpMessageHandler = mock,
            UseBinaryFormat = binary,
        });

    [Theory]
    [MemberData(nameof(UnaryCases))]
    public async Task UnaryContract(string caseId, bool binary)
    {
        var entry = Contract.CasesById[caseId];
        var mock = new ContractMock(binary);
        using var client = CreateClient(mock, binary);

        var request = entry.GetProperty("request");
        var service = request.GetProperty("service").GetString()!;
        var methodName = request.GetProperty("method").GetString()!;
        var requestJson = request.GetProperty("body").GetRawText();
        var expect = entry.GetProperty("expect");

        if (expect.GetProperty("kind").GetString() == "success")
        {
            var messages = await Contract.InvokeTypedAsync(client, service, methodName, requestJson);
            var single = Assert.Single(messages);
            var expectedBody = entry.GetProperty("response").GetProperty("body").GetRawText();
            var responseTypeName = Contract.MethodsByFullName[service + "/" + methodName]
                .GetProperty("responseType").GetString()!;
            Contract.AssertWireJsonMatches(
                Contract.MessageType(responseTypeName), expectedBody, Contract.ToProtoJson(single));
        }
        else
        {
            var error = await Assert.ThrowsAsync<TokulyException>(async () =>
            {
                await Contract.InvokeTypedAsync(client, service, methodName, requestJson);
            });
            Assert.Equal(request.GetProperty("path").GetString(), error.Path);
            Assert.Equal(entry.GetProperty("response").GetProperty("status").GetInt32(), error.HttpStatus);

            if (expect.TryGetProperty("code", out var code))
            {
                Assert.Equal(ConnectCodeExtensions.ParseConnectCode(code.GetString()), error.Code);
            }

            if (expect.TryGetProperty("message", out var messageText))
            {
                Assert.Contains(messageText.GetString()!, error.Message);
            }

            if (expect.TryGetProperty("reason", out var reason))
            {
                Assert.Equal(reason.GetString(), error.Reason);
            }

            if (expect.TryGetProperty("rawBody", out var rawBody))
            {
                Assert.Equal(rawBody.GetString(), error.RawBody);
            }

            if (caseId == "connect-error")
            {
                var detail = Assert.Single(error.Details);
                Assert.Equal("google.protobuf.StringValue", detail.Type);
                Assert.Equal("RATE_LIMITED", detail.Value);
            }
        }

        Assert.Equal("POST", mock.LastRequest!.Method);
        Assert.Equal(request.GetProperty("path").GetString(), mock.LastRequest.Path);
        Assert.Equal("Bearer contract-token", mock.LastRequest.Headers["authorization"]);
        Assert.Equal("csharp-contract-test", mock.LastRequest.Headers["x-tokuly-client"]);
    }

    [Theory]
    [MemberData(nameof(StreamCases))]
    public async Task StreamingContract(string caseId, bool binary)
    {
        var entry = Contract.CasesById[caseId];
        var mock = new ContractMock(binary);
        using var client = CreateClient(mock, binary);

        var request = entry.GetProperty("request");
        var service = request.GetProperty("service").GetString()!;
        var methodName = request.GetProperty("method").GetString()!;
        var requestJson = request.GetProperty("body").GetRawText();
        var expect = entry.GetProperty("expect");

        if (expect.GetProperty("kind").GetString() == "stream")
        {
            var messages = await Contract.InvokeTypedAsync(client, service, methodName, requestJson);
            var expectedMessages = entry.GetProperty("response").GetProperty("stream")
                .GetProperty("messages").EnumerateArray().ToList();
            Assert.Equal(expect.GetProperty("messageCount").GetInt32(), messages.Count);
            Assert.Equal(expectedMessages.Count, messages.Count);
            var responseTypeName = Contract.MethodsByFullName[service + "/" + methodName]
                .GetProperty("responseType").GetString()!;
            var responseType = Contract.MessageType(responseTypeName);
            foreach (var (expected, actual) in expectedMessages.Zip(messages))
            {
                Contract.AssertWireJsonMatches(responseType, expected.GetRawText(), Contract.ToProtoJson(actual));
            }
        }
        else
        {
            var error = await Assert.ThrowsAsync<TokulyException>(async () =>
            {
                await Contract.InvokeTypedAsync(client, service, methodName, requestJson);
            });
            Assert.Equal(ConnectCodeExtensions.ParseConnectCode(expect.GetProperty("code").GetString()), error.Code);
            Assert.Contains(expect.GetProperty("message").GetString()!, error.Message);
        }

        Assert.Equal("POST", mock.LastRequest!.Method);
        Assert.Equal(request.GetProperty("path").GetString(), mock.LastRequest.Path);
        Assert.Equal("Bearer contract-token", mock.LastRequest.Headers["authorization"]);
    }
}
