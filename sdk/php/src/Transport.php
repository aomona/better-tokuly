<?php

declare(strict_types=1);

namespace Tokuly\Sdk;

use Tokuly\Sdk\Errors\ConnectException;
use Tokuly\Sdk\Errors\TokulyException;
use Tokuly\Sdk\Http\CurlHttpHandler;
use Tokuly\Sdk\Http\HttpHandlerInterface;
use Tokuly\Sdk\Http\StreamChunk;
use Tokuly\Sdk\Http\StreamHead;

/**
 * Connect JSON transport: unary RPCs plus incremental server-streaming.
 *
 * - Unary: `POST {baseUrl}/{service}/{method}` with
 *   `Content-Type: application/json`.
 * - Server streaming: same path with `Content-Type: application/connect+json`;
 *   envelope frames are decoded incrementally as bytes arrive.
 * - protoJSON `lowerCamelCase` field names are used in both directions.
 * - Errors preserve HTTP status, Connect code/message/details, response
 *   metadata, the `x-tokuly-error` reason, and raw bodies for non-JSON
 *   gateway failures.
 */
final class Transport
{
    private HttpHandlerInterface $http;

    public function __construct(
        private readonly ClientOptions $options,
        ?HttpHandlerInterface $httpHandler = null,
    ) {
        $this->http = $httpHandler ?? $options->httpHandler ?? new CurlHttpHandler($options->timeoutMs);
    }

    /**
     * @param array<string,mixed> $body protoJSON request object
     * @param array<string,string> $headers Per-call extra headers
     * @return array{data: array<string,mixed>, headers: array<string,string>}
     */
    public function unary(string $service, string $method, array $body, array $headers = []): array
    {
        $requestHeaders = $this->buildHeaders('application/json', 'application/json', $headers);
        $response = $this->http->send('POST', $this->url($service, $method), $requestHeaders, self::encodeBody($body));
        if ($response->status !== 200) {
            throw self::errorFromResponse($response->status, $response->headers, $response->body);
        }
        return ['data' => self::decodeJsonObject($response->body, $response->status, $response->headers), 'headers' => $response->headers];
    }

    /**
     * @param array<string,mixed> $body protoJSON request object
     * @param array<string,string> $headers Per-call extra headers
     * @return iterable<array{data: array<string,mixed>, headers: array<string,string>}>
     *   Yields one decoded message at a time as frames arrive.
     */
    public function serverStreaming(string $service, string $method, array $body, array $headers = []): iterable
    {
        $requestHeaders = $this->buildHeaders('application/connect+json', 'application/connect+json', $headers);
        $parser = new EnvelopeParser();
        $head = null;
        $headers = [];
        $errorBody = '';
        foreach ($this->http->stream('POST', $this->url($service, $method), $requestHeaders, self::encodeBody($body)) as $event) {
            if ($event instanceof StreamHead) {
                $head = $event;
                $headers = $event->headers;
                continue;
            }
            if ($event instanceof StreamChunk) {
                if ($head !== null && $head->status !== 200) {
                    // Error responses are small; drain the stream for the body.
                    $errorBody .= $event->data;
                    continue;
                }
                foreach ($parser->feed($event->data) as $frame) {
                    $decoded = self::decodeJsonObject($frame['payload'], $head?->status ?? 200, $headers);
                    if ($frame['flags'] === ConnectEnvelope::FLAG_END) {
                        self::throwIfEndError($decoded, $headers);
                        return;
                    }
                    if ($frame['flags'] !== ConnectEnvelope::FLAG_DATA) {
                        throw new TokulyException("unknown Connect frame flags: {$frame['flags']}");
                    }
                    yield ['data' => $decoded, 'headers' => $headers];
                }
            }
        }
        if ($head === null) {
            throw new TokulyException('streaming request produced no response');
        }
        if ($head->status !== 200) {
            throw self::errorFromResponse($head->status, $headers, $errorBody);
        }
        if ($parser->pendingBytes() > 0) {
            throw new TokulyException('streaming response ended with an incomplete Connect frame');
        }
    }

    /** @param array<string,string> $extra */
    private function buildHeaders(string $contentType, string $accept, array $extra): array
    {
        $headers = [
            'Content-Type' => $contentType,
            'Accept' => $accept,
            'Connect-Protocol-Version' => '1',
        ];
        $token = $this->options->resolveAccessToken();
        if ($token !== null) {
            $headers['Authorization'] = "Bearer {$token}";
        }
        if ($this->options->clientPlatform !== null) {
            $headers['X-Tokuly-Client'] = $this->options->clientPlatform;
        }
        foreach ($this->options->headers as $name => $value) {
            $headers[$name] = $value;
        }
        foreach ($extra as $name => $value) {
            $headers[$name] = $value;
        }
        return $headers;
    }

    private function url(string $service, string $method): string
    {
        return $this->options->baseUrl . '/' . $service . '/' . $method;
    }

    /** @param array<string,mixed> $body */
    private static function encodeBody(array $body): string
    {
        if ($body === []) {
            return '{}';
        }
        $encoded = json_encode($body, \JSON_UNESCAPED_UNICODE | \JSON_UNESCAPED_SLASHES);
        if ($encoded === false) {
            throw new TokulyException('failed to encode request as JSON: ' . json_last_error_msg());
        }
        return $encoded;
    }

    /** @return array<string,mixed> */
    private static function decodeJsonObject(string $body, int $status, array $headers): array
    {
        if (trim($body) === '') {
            return [];
        }
        try {
            $decoded = json_decode($body, true, 512, \JSON_THROW_ON_ERROR);
        } catch (\JsonException $e) {
            throw self::errorFromResponse($status, $headers, $body, $e);
        }
        if (!is_array($decoded)) {
            throw self::errorFromResponse($status, $headers, $body);
        }
        return $decoded;
    }

    /** @param array<string,mixed> $end */
    private static function throwIfEndError(array $end, array $headers): void
    {
        if (!isset($end['error']) || !is_array($end['error'])) {
            return;
        }
        $error = $end['error'];
        throw new ConnectException(
            httpStatus: 200,
            code: isset($error['code']) ? (string) $error['code'] : null,
            message: isset($error['message']) ? (string) $error['message'] : '',
            details: isset($error['details']) && is_array($error['details']) ? array_values($error['details']) : [],
            reason: $headers['x-tokuly-error'] ?? null,
            headers: $headers,
        );
    }

    /** @param array<string,string> $headers */
    private static function errorFromResponse(int $status, array $headers, string $body, ?\Throwable $previous = null): ConnectException
    {
        $reason = $headers['x-tokuly-error'] ?? null;
        $trimmed = trim($body);
        if ($trimmed !== '' && ($trimmed[0] === '{')) {
            try {
                $decoded = json_decode($body, true, 512, \JSON_THROW_ON_ERROR);
                if (is_array($decoded) && array_key_exists('code', $decoded)) {
                    $details = isset($decoded['details']) && is_array($decoded['details']) ? array_values($decoded['details']) : [];
                    return new ConnectException(
                        httpStatus: $status,
                        code: isset($decoded['code']) ? (string) $decoded['code'] : null,
                        message: isset($decoded['message']) ? (string) $decoded['message'] : '',
                        details: $details,
                        reason: $reason,
                        headers: $headers,
                        previous: $previous,
                    );
                }
            } catch (\JsonException) {
                // Fall through to the raw-body error below.
            }
        }
        return new ConnectException(
            httpStatus: $status,
            code: null,
            message: $trimmed !== '' ? $trimmed : ("request failed with HTTP {$status}"),
            details: [],
            reason: $reason,
            headers: $headers,
            rawBody: $body !== '' ? $body : null,
            previous: $previous,
        );
    }
}
