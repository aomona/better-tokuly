<?php

declare(strict_types=1);

namespace Tokuly\Sdk;

/**
 * Incremental envelope parser: feed arbitrary byte chunks, receive complete
 * frames. Split frames across TCP segments are reassembled internally.
 */
final class EnvelopeParser
{
    private string $buffer = '';

    /** @return list<array{flags:int,payload:string}> */
    public function feed(string $chunk): array
    {
        if ($chunk === '') {
            return [];
        }
        $this->buffer .= $chunk;
        $parsed = ConnectEnvelope::parseBuffer($this->buffer);
        $this->buffer = $parsed['rest'];
        return $parsed['frames'];
    }

    public function pendingBytes(): int
    {
        return strlen($this->buffer);
    }
}
