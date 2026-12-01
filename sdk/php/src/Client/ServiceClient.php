<?php

declare(strict_types=1);

namespace Tokuly\Sdk\Client;

use Tokuly\Sdk\Message;
use Tokuly\Sdk\Transport;

/**
 * Base class for all generated service clients.
 */
abstract class ServiceClient
{
    public const SERVICE_NAME = '';

    /** @var array<string, array{kind: string, path: string, request: class-string<Message>, response: class-string<Message>}> */
    public const METHODS = [];

    public function __construct(
        protected readonly Transport $transport,
    ) {
    }

    public function getServiceName(): string
    {
        return static::SERVICE_NAME;
    }

    /**
     * @param Message|array<string,mixed> $request
     * @param class-string<Message> $requestClass
     * @param class-string<TResponse> $responseClass
     * @param array<string,string> $headers
     * @return TResponse
     * @template TResponse of Message
     */
    protected function callUnary(string $method, Message|array $request, string $requestClass, string $responseClass, array $headers = []): Message
    {
        $result = $this->transport->unary(static::SERVICE_NAME, $method, $this->requestArray($request, $requestClass), $headers);
        return $responseClass::fromArray($result['data']);
    }

    /**
     * @param Message|array<string,mixed> $request
     * @param class-string<Message> $requestClass
     * @param class-string<TResponse> $responseClass
     * @param array<string,string> $headers
     * @return iterable<TResponse>
     * @template TResponse of Message
     */
    protected function callServerStreaming(string $method, Message|array $request, string $requestClass, string $responseClass, array $headers = []): iterable
    {
        foreach ($this->transport->serverStreaming(static::SERVICE_NAME, $method, $this->requestArray($request, $requestClass), $headers) as $message) {
            yield $responseClass::fromArray($message['data']);
        }
    }

    /**
     * @param Message|array<string,mixed> $request
     * @param class-string<Message> $requestClass
     * @return array<string,mixed>
     */
    private function requestArray(Message|array $request, string $requestClass): array
    {
        if (is_array($request)) {
            return $requestClass::fromArray($request)->toArray();
        }
        if (!$request instanceof $requestClass) {
            throw new \InvalidArgumentException('expected instance of ' . $requestClass . ', got ' . $request::class);
        }
        return $request->toArray();
    }
}
