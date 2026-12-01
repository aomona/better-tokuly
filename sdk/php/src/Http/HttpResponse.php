<?php

declare(strict_types=1);

namespace Tokuly\Sdk\Http;

/** Buffered unary HTTP response. */
final class HttpResponse
{
    /**
     * @param array<string,string> $headers Lower-cased header name => value
     */
    public function __construct(
        public readonly int $status,
        public readonly array $headers,
        public readonly string $body,
    ) {
    }
}
