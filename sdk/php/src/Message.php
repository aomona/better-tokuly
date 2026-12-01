<?php

declare(strict_types=1);

namespace Tokuly\Sdk;

/**
 * Base class for all generated protobuf message value objects.
 *
 * Concrete classes declare their schema via {@see fieldDefs()} and typed
 * public properties named after the proto (snake_case) field names:
 *
 * ```
 * // [protoName, jsonName, fieldNumber, kind, cardinality, typeRef]
 * // kind: string|bool|int32|uint32|int64|uint64|double|bytes|enum|message
 * // cardinality: optional|repeated
 * // typeRef: null | 'timestamp' | ['enum', EnumClass::class]
 * //        | ['message', MsgClass::class] | ['map', keyKind, valueKind, valueRef]
 * protected static array $fieldDefs = [...];
 * ```
 *
 * Unknown input keys are ignored so newer server fields never break older
 * clients. `null` values are never serialized; empty lists/maps are omitted,
 * matching canonical protoJSON.
 */
abstract class Message
{
    /** @return list<array{0:string,1:string,2:int,3:string,4:string,5:mixed}> */
    protected static function fieldDefs(): array
    {
        return [];
    }

    public function __construct(array $data = [])
    {
        if ($data !== []) {
            $this->mergeFromArray($data);
        }
    }

    /** @param array<string,mixed> $data protoJSON (`lowerCamelCase`) or snake_case keys */
    public static function fromArray(array $data): static
    {
        $instance = new static();
        $instance->mergeFromArray($data);
        return $instance;
    }

    /** @param array<string,mixed> $data */
    public function mergeFromArray(array $data): void
    {
        foreach (static::fieldDefs() as $def) {
            [$protoName, $jsonName, , $kind, $cardinality, $typeRef] = $def;
            if (array_key_exists($protoName, $data)) {
                $raw = $data[$protoName];
            } elseif (array_key_exists($jsonName, $data)) {
                $raw = $data[$jsonName];
            } else {
                continue;
            }
            if ($raw === null) {
                continue;
            }
            if ($cardinality === 'repeated') {
                if (is_array($typeRef) && ($typeRef[0] ?? null) === 'map') {
                    $this->{$protoName} = self::coerceMap($raw, $typeRef, $protoName);
                } else {
                    if (!is_array($raw) || (array_is_list($raw) === false && $raw !== [])) {
                        throw new \InvalidArgumentException("field {$protoName} must be a list for repeated");
                    }
                    $out = [];
                    foreach (array_values($raw) as $item) {
                        $out[] = self::coerceSingle($item, $kind, $typeRef, $protoName);
                    }
                    $this->{$protoName} = $out;
                }
            } else {
                $this->{$protoName} = self::coerceSingle($raw, $kind, $typeRef, $protoName);
            }
        }
    }

    /** @return array<string,mixed> canonical protoJSON with lowerCamelCase keys */
    public function toArray(): array
    {
        $out = [];
        foreach (static::fieldDefs() as $def) {
            [$protoName, $jsonName, , $kind, $cardinality, $typeRef] = $def;
            /** @var mixed $value */
            $value = $this->{$protoName};
            if ($value === null) {
                continue;
            }
            if ($cardinality === 'repeated') {
                if (!is_array($value) || $value === []) {
                    continue;
                }
                if (is_array($typeRef) && ($typeRef[0] ?? null) === 'map') {
                    $mapped = [];
                    foreach ($value as $k => $v) {
                        $mapped[(string) $k] = self::encodeSingle($v, $typeRef[2], $typeRef[3], $protoName);
                    }
                    $out[$jsonName] = $mapped;
                } else {
                    $out[$jsonName] = array_map(
                        fn($item) => self::encodeSingle($item, $kind, $typeRef, $protoName),
                        array_values($value)
                    );
                }
            } else {
                $out[$jsonName] = self::encodeSingle($value, $kind, $typeRef, $protoName);
            }
        }
        return $out;
    }

    public function toJson(): string
    {
        $array = $this->toArray();
        if ($array === []) {
            return '{}';
        }
        $encoded = json_encode($array, \JSON_UNESCAPED_UNICODE | \JSON_UNESCAPED_SLASHES);
        if ($encoded === false) {
            throw new \RuntimeException('failed to encode message as JSON: ' . json_last_error_msg());
        }
        return $encoded;
    }

    public static function fromJson(string $json): static
    {
        try {
            $data = json_decode($json, true, 512, \JSON_THROW_ON_ERROR);
        } catch (\JsonException $e) {
            throw new \InvalidArgumentException('invalid JSON for ' . static::class . ': ' . $e->getMessage(), 0, $e);
        }
        if (!is_array($data)) {
            throw new \InvalidArgumentException('invalid JSON object for ' . static::class);
        }
        return static::fromArray($data);
    }

    /**
     * @param mixed $typeRef
     * @throws \InvalidArgumentException
     */
    private static function coerceSingle(mixed $value, string $kind, mixed $typeRef, string $field): mixed
    {
        switch ($kind) {
            case 'string':
                if (is_string($value) || is_int($value) || is_float($value) || is_bool($value)) {
                    return (string) $value;
                }
                break;
            case 'bool':
                if (is_bool($value) || $value === 0 || $value === 1 || $value === 'true' || $value === 'false') {
                    return is_string($value) ? $value === 'true' : (bool) $value;
                }
                break;
            case 'int32':
            case 'uint32':
                if (is_int($value)) {
                    self::checkIntRange($value, $kind, $field);
                    return $value;
                }
                if (is_string($value) && preg_match('/^-?\d+$/', $value)) {
                    $int = (int) $value;
                    self::checkIntRange($int, $kind, $field);
                    return $int;
                }
                if (is_float($value) && floor($value) === $value) {
                    $int = (int) $value;
                    self::checkIntRange($int, $kind, $field);
                    return $int;
                }
                break;
            case 'int64':
            case 'uint64':
                if (is_int($value)) {
                    return $value;
                }
                if (is_string($value) && preg_match('/^-?\d+$/', $value)) {
                    return $value;
                }
                break;
            case 'double':
                return ProtoJson::decodeDouble($value, $field);
            case 'bytes':
                return ProtoJson::decodeBytes($value, $field);
            case 'enum':
                if (is_string($value) || is_int($value)) {
                    /** @var class-string $enumClass */
                    $enumClass = $typeRef[1];
                    return ProtoJson::normalizeEnum($enumClass, $value, $field);
                }
                break;
            case 'message':
                if ($typeRef === 'timestamp') {
                    return ProtoJson::decodeTimestamp($value, $field);
                }
                /** @var class-string<Message> $messageClass */
                $messageClass = $typeRef[1];
                if ($value instanceof $messageClass) {
                    return $value;
                }
                if (is_array($value)) {
                    return $messageClass::fromArray($value);
                }
                break;
        }
        throw new \InvalidArgumentException("field {$field} has an invalid value for {$kind}");
    }

    /**
     * @param mixed $typeRef
     * @throws \InvalidArgumentException
     */
    private static function encodeSingle(mixed $value, string $kind, mixed $typeRef, string $field): mixed
    {
        switch ($kind) {
            case 'int64':
            case 'uint64':
                if (!is_int($value) && !is_string($value)) {
                    throw new \InvalidArgumentException("field {$field} must be int|string for {$kind}");
                }
                return ProtoJson::encodeInt64($value);
            case 'bytes':
                if (!is_string($value)) {
                    throw new \InvalidArgumentException("field {$field} must be a string for bytes");
                }
                return ProtoJson::encodeBytes($value);
            case 'double':
                if (!is_float($value) && !is_int($value) && !is_string($value)) {
                    throw new \InvalidArgumentException("field {$field} must be numeric for double");
                }
                return ProtoJson::encodeDouble($value);
            case 'enum':
                if (!is_string($value) && !is_int($value)) {
                    throw new \InvalidArgumentException("field {$field} must be string|int for enum");
                }
                /** @var class-string $enumClass */
                $enumClass = $typeRef[1];
                return ProtoJson::denormalizeEnum($enumClass, $value);
            case 'message':
                if ($value instanceof \DateTimeInterface) {
                    return ProtoJson::encodeTimestamp($value);
                }
                if ($value instanceof Message) {
                    return $value->toArray();
                }
                break;
            default:
                return $value;
        }
        throw new \InvalidArgumentException("field {$field} has an invalid value for {$kind}");
    }

    /**
     * protoJSON maps are objects; a list of `{key, value}` entries is also accepted.
     *
     * @param array{0:string,1:string,2:string,3:mixed} $typeRef
     * @return array<string,mixed>
     */
    private static function coerceMap(mixed $value, array $typeRef, string $field): array
    {
        [, $keyKind, $valueKind, $valueRef] = $typeRef;
        if (!is_array($value)) {
            throw new \InvalidArgumentException("field {$field} must be an object for map");
        }
        if (array_is_list($value)) {
            $entries = [];
            foreach ($value as $entry) {
                if (!is_array($entry) || !array_key_exists('key', $entry)) {
                    throw new \InvalidArgumentException("field {$field} has an invalid map entry");
                }
                $entries[$entry['key']] = $entry['value'] ?? null;
            }
            $value = $entries;
        }
        $out = [];
        foreach ($value as $k => $v) {
            $key = self::coerceMapKey($k, $keyKind, $field);
            $out[$key] = $v === null ? self::mapValueDefault($valueKind, $valueRef) : self::coerceSingle($v, $valueKind, $valueRef, $field);
        }
        return $out;
    }

    private static function coerceMapKey(int|string $key, string $keyKind, string $field): int|string
    {
        switch ($keyKind) {
            case 'string':
                return (string) $key;
            case 'bool':
                if (is_bool($key)) {
                    return $key;
                }
                if ($key === 'true' || $key === 1 || $key === '1') {
                    return true;
                }
                if ($key === 'false' || $key === 0 || $key === '0') {
                    return false;
                }
                break;
            default: // int32/uint32/int64/uint64
                if (is_int($key)) {
                    return $key;
                }
                if (is_string($key) && preg_match('/^-?\d+$/', $key)) {
                    return $keyKind === 'int64' || $keyKind === 'uint64' ? $key : (int) $key;
                }
        }
        throw new \InvalidArgumentException("field {$field} has an invalid map key");
    }

    private static function mapValueDefault(string $valueKind, mixed $valueRef): mixed
    {
        if ($valueKind === 'message') {
            if ($valueRef === 'timestamp') {
                return new \DateTimeImmutable('@0');
            }
            /** @var class-string<Message> $messageClass */
            $messageClass = $valueRef[1];
            return new $messageClass();
        }
        if ($valueKind === 'enum') {
            $values = $valueRef[1]::VALUES;
            $first = array_key_first($values);
            return $first ?? 0;
        }
        return match ($valueKind) {
            'string', 'bytes' => '',
            'bool' => false,
            'double' => 0.0,
            default => 0,
        };
    }

    private static function checkIntRange(int $value, string $kind, string $field): void
    {
        $valid = $kind === 'int32'
            ? ($value >= -2147483648 && $value <= 2147483647)
            : ($value >= 0 && $value <= 4294967295);
        if (!$valid) {
            throw new \InvalidArgumentException("field {$field} is out of range for {$kind}");
        }
    }
}
