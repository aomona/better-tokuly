<?php

declare(strict_types=1);

namespace Tokuly\Sdk;

/**
 * Scalar conversions between PHP values and protoJSON representation.
 *
 * - 64-bit integers use protoJSON string form on the wire; PHP callers may
 *   pass either `int` or numeric `string` and the stored form is preserved.
 * - `bytes` fields are raw PHP strings in memory and base64 on the wire.
 * - `google.protobuf.Timestamp` maps to `\DateTimeImmutable` (microsecond
 *   precision; RFC 3339 with `Z` suffix on the wire).
 * - `double` NaN/±Infinity map to the protoJSON strings "NaN"/"Infinity"/"-Infinity".
 */
final class ProtoJson
{
    private function __construct()
    {
    }

    public static function encodeInt64(int|string $value): int|string
    {
        if (is_int($value)) {
            return (string) $value;
        }
        if (!is_numeric($value)) {
            throw new \InvalidArgumentException('int64/uint64 value must be an int or numeric string, got: ' . var_export($value, true));
        }
        return $value;
    }

    public static function decodeInt64(mixed $value, string $field): int|string
    {
        if (is_int($value) || is_float($value)) {
            return (int) $value;
        }
        if (is_string($value) && is_numeric($value)) {
            return $value;
        }
        throw new \InvalidArgumentException("field {$field} must be an int or numeric string for int64/uint64");
    }

    public static function encodeBytes(string $raw): string
    {
        return base64_encode($raw);
    }

    public static function decodeBytes(mixed $value, string $field): string
    {
        if (!is_string($value)) {
            throw new \InvalidArgumentException("field {$field} must be a base64 string for bytes");
        }
        if ($value === '') {
            return '';
        }
        $decoded = base64_decode($value, true);
        if ($decoded === false) {
            throw new \InvalidArgumentException("field {$field} is not valid base64");
        }
        return $decoded;
    }

    public static function encodeTimestamp(\DateTimeInterface $value): string
    {
        $utc = \DateTimeImmutable::createFromInterface($value)->setTimezone(new \DateTimeZone('UTC'));
        $base = $utc->format('Y-m-d\TH:i:s');
        $micros = $utc->format('u');
        if ($micros !== '000000') {
            $base .= '.' . rtrim($micros, '0');
        }
        return $base . 'Z';
    }

    public static function decodeTimestamp(mixed $value, string $field): \DateTimeImmutable
    {
        if ($value instanceof \DateTimeInterface) {
            return \DateTimeImmutable::createFromInterface($value);
        }
        if (is_array($value) && isset($value['seconds'])) {
            $seconds = (int) $value['seconds'];
            $nanos = (int) ($value['nanos'] ?? 0);
            $dt = \DateTimeImmutable::createFromFormat('U', (string) $seconds);
            if ($dt === false) {
                throw new \InvalidArgumentException("field {$field} has an invalid Timestamp");
            }
            return $dt->setTimezone(new \DateTimeZone('UTC'))->modify(sprintf('+%d microseconds', (int) ($nanos / 1000)));
        }
        if (!is_string($value)) {
            throw new \InvalidArgumentException("field {$field} must be an RFC 3339 string for Timestamp");
        }
        try {
            return new \DateTimeImmutable($value);
        } catch (\Exception $e) {
            throw new \InvalidArgumentException("field {$field} is not a valid RFC 3339 timestamp: {$value}", 0, $e);
        }
    }

    public static function encodeDouble(float|int $value): float|int|string
    {
        $float = (float) $value;
        if (is_nan($float)) {
            return 'NaN';
        }
        if ($float === \INF) {
            return 'Infinity';
        }
        if ($float === -\INF) {
            return '-Infinity';
        }
        return $float;
    }

    public static function decodeDouble(mixed $value, string $field): float
    {
        if (is_string($value)) {
            if ($value === 'NaN') {
                return \NAN;
            }
            if ($value === 'Infinity') {
                return \INF;
            }
            if ($value === '-Infinity') {
                return -\INF;
            }
        }
        if (!is_numeric($value)) {
            throw new \InvalidArgumentException("field {$field} must be numeric for double");
        }
        return (float) $value;
    }

    /**
     * @param class-string $enumClass Generated enum class with a VALUES constant
     */
    public static function normalizeEnum(string $enumClass, string|int $value, string $field): string|int
    {
        if (is_int($value)) {
            return $value;
        }
        $values = $enumClass::VALUES;
        if (!array_key_exists($value, $values)) {
            throw new \InvalidArgumentException("field {$field} has unknown {$enumClass} name: {$value}");
        }
        return $value;
    }

    /**
     * @param class-string $enumClass Generated enum class with a VALUES constant
     */
    public static function denormalizeEnum(string $enumClass, string|int $value): string|int
    {
        if (is_string($value)) {
            return $value;
        }
        foreach ($enumClass::VALUES as $name => $number) {
            if ($number === $value) {
                return $name;
            }
        }
        return $value;
    }
}
