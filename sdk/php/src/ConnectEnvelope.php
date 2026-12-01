<?php

declare(strict_types=1);

namespace Tokuly\Sdk;

/**
 * Connect streaming envelope framing.
 *
 * Every streaming message is prefixed with 5 bytes: a 1-byte flag followed
 * by the big-endian 32-bit payload length. Data frames use flag `0x00`;
 * the end-of-stream frame uses flag `0x02` and carries either
 * `{"metadata": {...}}` or `{"error": {"code","message","details"}}`.
 */
final class ConnectEnvelope
{
    public const FLAG_DATA = 0;
    public const FLAG_END = 2;

    private function __construct()
    {
    }

    public static function encodeData(string $payload): string
    {
        return chr(self::FLAG_DATA) . pack('N', strlen($payload)) . $payload;
    }

    /** @param array<string,mixed> $end */
    public static function encodeEnd(array $end): string
    {
        $payload = json_encode($end, \JSON_UNESCAPED_UNICODE | \JSON_UNESCAPED_SLASHES);
        if ($payload === false) {
            throw new \RuntimeException('failed to encode end frame: ' . json_last_error_msg());
        }
        return chr(self::FLAG_END) . pack('N', strlen($payload)) . $payload;
    }

    /**
     * Parse as many complete frames as possible from a buffer.
     *
     * @return array{frames: list<array{flags:int,payload:string}>, rest: string}
     */
    public static function parseBuffer(string $buffer): array
    {
        $frames = [];
        $offset = 0;
        $length = strlen($buffer);
        while ($length - $offset >= 5) {
            $flags = ord($buffer[$offset]);
            $size = unpack('N', substr($buffer, $offset + 1, 4))[1];
            if ($length - $offset - 5 < $size) {
                break;
            }
            $frames[] = ['flags' => $flags, 'payload' => substr($buffer, $offset + 5, $size)];
            $offset += 5 + $size;
        }
        return ['frames' => $frames, 'rest' => substr($buffer, $offset)];
    }
}
