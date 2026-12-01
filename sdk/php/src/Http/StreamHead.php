<?php

declare(strict_types=1);

namespace Tokuly\Sdk\Http;

/** First event of a streaming response: status line + headers. */
final class StreamHead
{
    /**
     * @param array<string,string> $headers Lower-cased header name => value
     */
    public function __construct(
        public readonly int $status,
        public readonly array $headers,
    ) {
    }
}
