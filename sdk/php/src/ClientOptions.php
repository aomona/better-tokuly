<?php

declare(strict_types=1);

namespace Tokuly\Sdk;

/**
 * Configuration for {@see TokulyClient}.
 *
 * accessToken accepts either a static bearer token string or a
 * zero-argument callable returning `string|null` invoked before each request.
 */
final class ClientOptions
{
    public readonly string $baseUrl;
    /** @var string|callable|null */
    public readonly mixed $accessToken;
    public readonly ?int $timeoutMs;
    public readonly ?string $clientPlatform;
    /** @var array<string,string> */
    public readonly array $headers;
    public readonly ?Http\HttpHandlerInterface $httpHandler;

    /**
     * @param string $baseUrl Base URL of the Tokuly API, e.g. https://api.tokuly.com
     * @param string|callable|null $accessToken Static token or `fn(): ?string` provider
     * @param int|null $timeoutMs Per-call timeout in milliseconds (0 or null = no timeout)
     * @param string|null $clientPlatform Value sent as the `x-tokuly-client` header
     * @param array<string,string> $headers Extra headers added to every request
     */
    public function __construct(
        string $baseUrl,
        string|callable|null $accessToken = null,
        ?int $timeoutMs = null,
        ?string $clientPlatform = null,
        array $headers = [],
        ?Http\HttpHandlerInterface $httpHandler = null,
    ) {
        $baseUrl = rtrim(trim($baseUrl), '/');
        if ($baseUrl === '') {
            throw new \InvalidArgumentException('baseUrl is required');
        }
        $this->baseUrl = $baseUrl;
        $this->accessToken = $accessToken;
        $this->timeoutMs = $timeoutMs;
        $this->clientPlatform = $clientPlatform;
        $this->headers = $headers;
        $this->httpHandler = $httpHandler;
    }

    /** @param array<string,mixed> $options */
    public static function fromArray(array $options): self
    {
        return new self(
            baseUrl: (string) ($options['baseUrl'] ?? ''),
            accessToken: $options['accessToken'] ?? null,
            timeoutMs: isset($options['timeoutMs']) ? (int) $options['timeoutMs'] : null,
            clientPlatform: isset($options['clientPlatform']) ? (string) $options['clientPlatform'] : null,
            headers: (array) ($options['headers'] ?? []),
            httpHandler: $options['httpHandler'] ?? null,
        );
    }

    public function resolveAccessToken(): ?string
    {
        $token = $this->accessToken;
        if (is_callable($token)) {
            $token = $token();
        }
        if ($token === null || $token === '') {
            return null;
        }
        return (string) $token;
    }
}
