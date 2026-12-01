<?php

declare(strict_types=1);

namespace Tokuly\Sdk\Http;

/** A raw byte chunk of a streaming response body. */
final class StreamChunk
{
    public function __construct(
        public readonly string $data,
    ) {
    }
}
