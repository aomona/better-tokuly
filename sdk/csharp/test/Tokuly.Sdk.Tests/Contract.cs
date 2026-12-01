using System.Reflection;
using System.Text;
using System.Text.Json;
using Google.Protobuf;
using Google.Protobuf.Reflection;

namespace Tokuly.Sdk.Tests;

/// <summary>Shared contract-test infrastructure: loads cases.json/rpcs.json and drives typed clients.</summary>
internal static class Contract
{
    internal static readonly JsonDocument Cases = Load("cases.json");
    internal static readonly JsonDocument Catalog = Load("rpcs.json");

    internal static readonly Assembly SdkAssembly = typeof(TokulyClient).Assembly;

    internal static readonly IReadOnlyDictionary<string, JsonElement> CasesById =
        Cases.RootElement.GetProperty("cases").EnumerateArray()
            .ToDictionary(c => c.GetProperty("id").GetString()!, c => c);

    internal static readonly IReadOnlyDictionary<string, JsonElement> MethodsByFullName =
        Catalog.RootElement.GetProperty("services").EnumerateArray()
            .SelectMany(s => s.GetProperty("methods").EnumerateArray())
            .ToDictionary(m => m.GetProperty("fullName").GetString()!, m => m);

    private static JsonDocument Load(string name)
    {
        using var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream(name)
            ?? throw new InvalidOperationException($"embedded resource {name} not found");
        return JsonDocument.Parse(stream);
    }

    internal static string CSharpNamespace(string protoPackage) =>
        string.Join(".", protoPackage.Split('.').Select(p => char.ToUpperInvariant(p[0]) + p[1..]));

    internal static Type MessageType(string protoFullName)
    {
        var package = protoFullName[..protoFullName.LastIndexOf('.')];
        var name = protoFullName[(protoFullName.LastIndexOf('.') + 1)..];
        return SdkAssembly.GetType($"{CSharpNamespace(package)}.{name}")
            ?? throw new InvalidOperationException($"message type {protoFullName} not found in SDK assembly");
    }

    internal static IMessage ParseJson(Type messageType, string json)
    {
        var parser = typeof(JsonParser)
            .GetMethod("Parse", BindingFlags.Public | BindingFlags.Instance, new[] { typeof(string) })!
            .MakeGenericMethod(messageType);
        return (IMessage)parser.Invoke(JsonParser.Default, new object[] { json })!;
    }

    internal static IMessage ParseBinary(Type messageType, byte[] bytes)
    {
        var parserProperty = messageType.GetProperty("Parser", BindingFlags.Public | BindingFlags.Static)
            ?? throw new InvalidOperationException($"no Parser on {messageType}");
        var parser = parserProperty.GetValue(null)!;
        var parseFrom = parser.GetType().GetMethod("ParseFrom", new[] { typeof(byte[]) })!;
        return (IMessage)parseFrom.Invoke(parser, new object[] { bytes })!;
    }

    internal static string ToProtoJson(IMessage message) => JsonFormatter.Default.Format(message);

    /// <summary>Invokes a generated typed client method and returns decoded response message(s).</summary>
    internal static async Task<List<IMessage>> InvokeTypedAsync(
        TokulyClient client, string serviceFullName, string methodName, string requestJson,
        CancellationToken cancellationToken = default)
    {
        var method = MethodsByFullName[serviceFullName + "/" + methodName];
        var requestType = MessageType(method.GetProperty("requestType").GetString()!);
        var request = ParseJson(requestType, requestJson);

        var domain = serviceFullName.Split('.')[1];
        var serviceShort = serviceFullName[(serviceFullName.LastIndexOf('.') + 1)..];
        var domainProp = typeof(TokulyClient).GetProperty(
            char.ToUpperInvariant(domain[0]) + domain[1..])!;
        var domainClients = domainProp.GetValue(client)!;
        var serviceClient = domainClients.GetType().GetProperty(serviceShort)!.GetValue(domainClients)!;
        var rpc = serviceClient.GetType().GetMethod(methodName + "Async")!;
        var result = rpc.Invoke(serviceClient, new object[] { request, cancellationToken })!;

        if (result is Task task)
        {
            await task.ConfigureAwait(false);
            var value = task.GetType().GetProperty("Result")!.GetValue(task);
            return new List<IMessage> { (IMessage)value! };
        }

        // IAsyncEnumerable<T> is covariant: enumerate incrementally like a real subscriber.
        var messages = new List<IMessage>();
        var stream = (IAsyncEnumerable<IMessage>)result;
        var asyncEnumerator = stream.GetAsyncEnumerator(cancellationToken);
        try
        {
            while (await asyncEnumerator.MoveNextAsync().ConfigureAwait(false))
            {
                messages.Add(asyncEnumerator.Current);
            }
        }
        finally
        {
            await asyncEnumerator.DisposeAsync().ConfigureAwait(false);
        }

        return messages;
    }

    /// <summary>Recursive protoJSON comparison: same key sets at every level, scalar equality.</summary>
    internal static void AssertJsonKeysMatch(JsonElement expected, JsonElement actual, string path = "$")
    {
        if (expected.ValueKind != actual.ValueKind)
        {
            // Numbers may differ in representation only (e.g. 1 vs 1.0).
            if (expected.ValueKind == JsonValueKind.Number && actual.ValueKind == JsonValueKind.Number
                && expected.GetRawText() == actual.GetRawText())
            {
                return;
            }

            throw new Xunit.Sdk.XunitException($"kind mismatch at {path}: {expected.ValueKind} vs {actual.ValueKind}");
        }

        switch (expected.ValueKind)
        {
            case JsonValueKind.Object:
                var expectedKeys = expected.EnumerateObject().Select(p => p.Name).OrderBy(k => k).ToList();
                var actualKeys = actual.EnumerateObject().Select(p => p.Name).OrderBy(k => k).ToList();
                Xunit.Assert.Equal(expectedKeys, actualKeys);
                foreach (var property in expected.EnumerateObject())
                {
                    AssertJsonKeysMatch(property.Value, actual.GetProperty(property.Name), path + "." + property.Name);
                }

                break;
            case JsonValueKind.Array:
                Xunit.Assert.Equal(expected.GetArrayLength(), actual.GetArrayLength());
                var i = 0;
                foreach (var (e, a) in expected.EnumerateArray().Zip(actual.EnumerateArray()))
                {
                    AssertJsonKeysMatch(e, a, $"{path}[{i++}]");
                }

                break;
            default:
                Xunit.Assert.Equal(expected.GetRawText(), actual.GetRawText());
                break;
        }
    }

    /// <summary>
    /// Wire-level protoJSON comparison: the actual payload must match the
    /// canonical protoJSON rendering of the expected payload exactly, including
    /// lowerCamelCase key sets (defaults are omitted on both sides).
    /// </summary>
    internal static void AssertWireJsonMatches(Type messageType, string expectedJson, string actualJson)
    {
        var canonical = ToProtoJson(ParseJson(messageType, expectedJson));
        using var expected = JsonDocument.Parse(canonical);
        using var actual = JsonDocument.Parse(actualJson);
        AssertJsonKeysMatch(expected.RootElement, actual.RootElement);
    }

    internal static void AssertNormalizedEqual(Type messageType, string expectedJson, string actualJson)
    {
        var expected = ToProtoJson(ParseJson(messageType, expectedJson));
        var actual = ToProtoJson(ParseJson(messageType, actualJson));
        using var e = JsonDocument.Parse(expected);
        using var a = JsonDocument.Parse(actual);
        AssertJsonKeysMatch(e.RootElement, a.RootElement);
    }
}
