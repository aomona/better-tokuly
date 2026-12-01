using System.Reflection;

namespace Tokuly.Sdk.Tests;

/// <summary>
/// Guards the complete API surface: every service and RPC in
/// sdk/catalog/rpcs.json must have a generated typed client and method.
/// All expected counts are derived from the embedded catalog at runtime;
/// no service/RPC totals are hard-coded here.
/// </summary>
public sealed class ServiceCoverageTests
{
    private static readonly Assembly SdkAssembly = typeof(TokulyClient).Assembly;

    private static IEnumerable<Type> ServiceClientTypes() =>
        SdkAssembly.GetTypes().Where(t =>
            t.IsClass && !t.IsAbstract && t.Name.EndsWith("Client", StringComparison.Ordinal)
            && t.Namespace?.StartsWith("Tokuly.Sdk.", StringComparison.Ordinal) == true
            && t != typeof(TokulyClient));

    [Fact]
    public void CatalogCountsAreSelfConsistent()
    {
        var catalog = Contract.Catalog.RootElement;
        var services = catalog.GetProperty("services").EnumerateArray().ToList();
        var expectedServices = catalog.GetProperty("serviceCount").GetInt32();
        var expectedMethods = catalog.GetProperty("methodCount").GetInt32();

        Assert.Equal(expectedServices, services.Count);
        Assert.Equal(expectedMethods, services.Sum(s => s.GetProperty("methods").GetArrayLength()));
    }

    [Fact]
    public void EveryServiceHasAGeneratedClient()
    {
        var catalog = Contract.Catalog.RootElement;
        var services = catalog.GetProperty("services").EnumerateArray().ToList();
        var clients = ServiceClientTypes().ToDictionary(t => t.FullName!);
        var missing = new List<string>();
        foreach (var service in services)
        {
            var domain = service.GetProperty("domain").GetString()!;
            var shortName = service.GetProperty("name").GetString()!.Split('.').Last();
            var accessor = char.ToUpperInvariant(domain[0]) + domain[1..];
            var fullName = $"Tokuly.Sdk.{accessor}.{shortName}Client";
            if (!clients.ContainsKey(fullName))
            {
                missing.Add(fullName);
            }
        }

        Assert.Empty(missing);
        Assert.Equal(services.Count, clients.Count);
    }

    [Fact]
    public void EveryRpcHasAGeneratedMethod()
    {
        var catalog = Contract.Catalog.RootElement;
        var expectedTotal = catalog.GetProperty("methodCount").GetInt32();
        var expectedStreaming = catalog.GetProperty("services").EnumerateArray()
            .SelectMany(s => s.GetProperty("methods").EnumerateArray())
            .Count(m => m.GetProperty("kind").GetString() != "unary");

        var missing = new List<string>();
        var total = 0;
        var streaming = 0;
        foreach (var service in catalog.GetProperty("services").EnumerateArray())
        {
            var domain = service.GetProperty("domain").GetString()!;
            var shortName = service.GetProperty("name").GetString()!.Split('.').Last();
            var accessor = char.ToUpperInvariant(domain[0]) + domain[1..];
            var clientType = SdkAssembly.GetType($"Tokuly.Sdk.{accessor}.{shortName}Client")!;
            var methods = clientType.GetMethods(BindingFlags.Public | BindingFlags.Instance | BindingFlags.DeclaredOnly)
                .Where(m => !m.IsSpecialName)
                .ToDictionary(m => m.Name);
            foreach (var method in service.GetProperty("methods").EnumerateArray())
            {
                total++;
                var expected = method.GetProperty("name").GetString()! + "Async";
                if (!methods.TryGetValue(expected, out var info))
                {
                    missing.Add($"{service.GetProperty("name")}#{expected}");
                    continue;
                }

                if (method.GetProperty("kind").GetString() == "server_streaming")
                {
                    streaming++;
                    Assert.True(info.ReturnType.IsGenericType
                        && info.ReturnType.GetGenericTypeDefinition() == typeof(IAsyncEnumerable<>),
                        $"{expected} must return IAsyncEnumerable<T>");
                }
                else
                {
                    Assert.True(info.ReturnType.IsGenericType
                        && info.ReturnType.GetGenericTypeDefinition() == typeof(Task<>),
                        $"{expected} must return Task<T>");
                }
            }
        }

        Assert.Empty(missing);
        Assert.Equal(expectedTotal, total);
        Assert.Equal(expectedStreaming, streaming);
    }

    [Fact]
    public void TokulyClientExposesEveryDomain()
    {
        var domains = Contract.Catalog.RootElement.GetProperty("services").EnumerateArray()
            .Select(s => s.GetProperty("domain").GetString()!)
            .Distinct()
            .OrderBy(d => d)
            .ToList();
        Assert.NotEmpty(domains);
        foreach (var domain in domains)
        {
            var property = typeof(TokulyClient).GetProperty(
                char.ToUpperInvariant(domain[0]) + domain[1..]);
            Assert.NotNull(property);
        }
    }

    [Fact]
    public void ServiceDescriptorsCoverEveryRpc()
    {
        var catalog = Contract.Catalog.RootElement;
        var expectedTotal = catalog.GetProperty("methodCount").GetInt32();
        var total = 0;
        foreach (var service in catalog.GetProperty("services").EnumerateArray())
        {
            var domain = service.GetProperty("domain").GetString()!;
            var shortName = service.GetProperty("name").GetString()!.Split('.').Last();
            var accessor = char.ToUpperInvariant(domain[0]) + domain[1..];
            var descriptor = SdkAssembly.GetType($"Tokuly.Sdk.ServiceDescriptors+{accessor}_{shortName}");
            Assert.NotNull(descriptor);
            var serviceName = (string)descriptor!.GetField("ServiceFullName")!.GetValue(null)!;
            Assert.Equal(service.GetProperty("name").GetString(), serviceName);
            var methodNames = descriptor.GetNestedType("Methods")!.GetFields(BindingFlags.Public | BindingFlags.Static)
                .ToDictionary(f => f.Name, f => (string)f.GetValue(null)!);
            foreach (var method in service.GetProperty("methods").EnumerateArray())
            {
                total++;
                var name = method.GetProperty("name").GetString()!;
                Assert.True(methodNames.TryGetValue(name, out var value) && value == name);
            }
        }

        Assert.Equal(expectedTotal, total);
    }
}
