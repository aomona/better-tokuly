<?php

declare(strict_types=1);

namespace Tokuly\Sdk\Tests\Support;

/** Minimal assertion library so the suite runs on plain PHP with no dependencies. */
final class Assert
{
    public static int $count = 0;

    public static function same(mixed $expected, mixed $actual, string $message = ''): void
    {
        self::$count++;
        if ($expected !== $actual) {
            throw new AssertionFailed(
                ($message !== '' ? $message . ': ' : '')
                . 'expected ' . self::export($expected) . ', got ' . self::export($actual)
            );
        }
    }

    public static function equal(mixed $expected, mixed $actual, string $message = ''): void
    {
        self::$count++;
        if ($expected != $actual) {
            throw new AssertionFailed(
                ($message !== '' ? $message . ': ' : '')
                . 'expected ' . self::export($expected) . ', got ' . self::export($actual)
            );
        }
    }

    public static function true(mixed $actual, string $message = ''): void
    {
        self::same(true, $actual, $message);
    }

    public static function null(mixed $actual, string $message = ''): void
    {
        self::same(null, $actual, $message);
    }

    public static function contains(string $needle, string $haystack, string $message = ''): void
    {
        self::$count++;
        if (!str_contains($haystack, $needle)) {
            throw new AssertionFailed(($message !== '' ? $message . ': ' : '') . "expected to find '{$needle}' in '{$haystack}'");
        }
    }

    public static function instanceOf(string $expected, mixed $actual, string $message = ''): void
    {
        self::$count++;
        if (!($actual instanceof $expected)) {
            throw new AssertionFailed(
                ($message !== '' ? $message . ': ' : '') . 'expected instance of ' . $expected . ', got ' . (is_object($actual) ? $actual::class : gettype($actual))
            );
        }
    }

    /**
     * @param class-string<\Throwable> $expected
     * @return \Throwable the caught exception for further assertions
     */
    public static function throws(string $expected, callable $fn, string $message = ''): \Throwable
    {
        self::$count++;
        try {
            $fn();
        } catch (\Throwable $e) {
            if (!($e instanceof $expected)) {
                throw new AssertionFailed(
                    ($message !== '' ? $message . ': ' : '') . 'expected ' . $expected . ', got ' . $e::class . ': ' . $e->getMessage()
                );
            }
            return $e;
        }
        throw new AssertionFailed(($message !== '' ? $message . ': ' : '') . 'expected ' . $expected . ' to be thrown, nothing was thrown');
    }

    public static function export(mixed $value): string
    {
        if (is_string($value) && strlen($value) > 500) {
            $value = substr($value, 0, 500) . '…';
        }
        return var_export($value, true);
    }
}

final class AssertionFailed extends \RuntimeException
{
}
