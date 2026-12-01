<?php

declare(strict_types=1);

namespace Tokuly\Sdk\Http;

/**
 * Transport-agnostic HTTP layer.
 *
 * `send()` buffers the full response (unary RPCs). `stream()` yields a
 * {@see StreamHead} first and then {@see StreamChunk} values incrementally
 * as bytes arrive, so server-streaming RPCs never buffer the whole stream.
 */
interface HttpHandlerInterface
{
    /** @param array<string,string> $headers */
    public function send(string $method, string $url, array $headers, string $body): HttpResponse;

    /** @param array<string,string> $headers
     *  @return iterable<StreamHead|StreamChunk> */
    public function stream(string $method, string $url, array $headers, string $body): iterable;
}
