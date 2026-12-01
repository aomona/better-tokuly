<?php

declare(strict_types=1);

namespace Tokuly\Sdk;

use Tokuly\Sdk\Client\ServiceClient;
use Tokuly\Sdk\Errors\TokulyException;

/**
 * Typed Tokuly API client backed by generated protobuf message types and a
 * Connect JSON transport.
 *
 * Use a generated per-service accessor (see `src/Generated/ServiceAccessors.php`)
 * for a typed client, `service()` for any service by name, or `call()` /
 * `stream()` as a low-level escape hatch returning plain protoJSON arrays:
 *
 * ```php
 * $tokuly = new TokulyClient(['baseUrl' => 'https://api.tokuly.com', 'accessToken' => $token]);
 * $response = $tokuly->authService()->checkHandle(['handle' => 'alice']);
 * echo $response->available ? "ok\n" : "taken\n";
 * ```
 */
class TokulyClient
{
    use Generated\ServiceAccessors;

    private readonly ClientOptions $options;
    private readonly Transport $transport;

    /** @var array<string, ServiceClient> */
    private array $clients = [];

    /**
     * @param ClientOptions|array<string,mixed> $options
     */
    public function __construct(ClientOptions|array $options)
    {
        $this->options = $options instanceof ClientOptions ? $options : ClientOptions::fromArray($options);
        $this->transport = new Transport($this->options);
    }

    public function getOptions(): ClientOptions
    {
        return $this->options;
    }

    public function getTransport(): Transport
    {
        return $this->transport;
    }

    /**
     * Returns a typed client for any service by fully-qualified name,
     * e.g. `tokuly.identity.v1.AuthService`.
     */
    public function service(string $serviceFullName): ServiceClient
    {
        if (isset($this->clients[$serviceFullName])) {
            return $this->clients[$serviceFullName];
        }
        $map = Generated\ServiceMap::clients();
        if (!isset($map[$serviceFullName])) {
            throw new TokulyException("unknown Tokuly service: {$serviceFullName}");
        }
        $class = $map[$serviceFullName];
        return $this->clients[$serviceFullName] = new $class($this->transport);
    }

    /**
     * Low-level escape hatch: call any unary RPC, working with plain
     * protoJSON arrays instead of generated message classes.
     *
     * @param array<string,mixed> $request protoJSON request object
     * @param array<string,string> $headers Per-call extra headers
     * @return array{data: array<string,mixed>, headers: array<string,string>}
     */
    public function call(string $serviceFullName, string $method, array $request = [], array $headers = []): array
    {
        return $this->transport->unary($serviceFullName, $method, $request, $headers);
    }

    /**
     * Low-level escape hatch for server-streaming RPCs.
     *
     * @param array<string,mixed> $request protoJSON request object
     * @param array<string,string> $headers Per-call extra headers
     * @return iterable<array{data: array<string,mixed>, headers: array<string,string>}>
     */
    public function stream(string $serviceFullName, string $method, array $request = [], array $headers = []): iterable
    {
        yield from $this->transport->serverStreaming($serviceFullName, $method, $request, $headers);
    }
}
