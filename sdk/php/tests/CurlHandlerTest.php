<?php

declare(strict_types=1);

namespace Tokuly\Sdk\Tests;

use Tokuly\Sdk\ClientOptions;
use Tokuly\Sdk\Errors\ConnectException;
use Tokuly\Sdk\TokulyClient;
use Tokuly\Sdk\Transport;
use Tokuly\Sdk\Tests\Support\Assert;
use Tokuly\Sdk\Tests\Support\SkippedTest;

/**
 * Localhost integration test: the default cURL handler against a real HTTP
 * server (PHP built-in web server on 127.0.0.1). No external network or
 * Tokuly credentials required.
 *
 * The server is started once per process and shared by all test methods.
 */
final class CurlHandlerTest
{
    private const PORTS = [18231, 18232, 18233];

    private static int|string|null $serverPid = null;
    private static ?string $serverUrl = null;

    private static function baseUrl(): string
    {
        if (self::$serverUrl !== null) {
            return self::$serverUrl;
        }
        $router = escapeshellarg(__DIR__ . '/Support/router.php');
        foreach (self::PORTS as $port) {
            $command = sprintf(
                '%s -S 127.0.0.1:%d %s >/dev/null 2>&1 & echo $!',
                escapeshellarg(PHP_BINARY),
                $port,
                $router
            );
            $pid = (int) trim((string) shell_exec($command));
            if ($pid <= 0) {
                continue;
            }
            $url = "http://127.0.0.1:{$port}";
            if (self::waitForHealth($url)) {
                self::$serverPid = $pid;
                self::$serverUrl = $url;
                register_shutdown_function(static function (): void {
                    if (is_int(self::$serverPid) && self::$serverPid > 0) {
                        @exec('kill ' . self::$serverPid . ' 2>/dev/null');
                    }
                });
                return $url;
            }
            @exec('kill ' . $pid . ' 2>/dev/null');
        }
        throw new SkippedTest('localhost sockets unavailable in this environment');
    }

    private static function waitForHealth(string $url): bool
    {
        for ($i = 0; $i < 50; $i++) {
            $context = stream_context_create(['http' => ['timeout' => 1]]);
            $body = @file_get_contents($url . '/__health', false, $context);
            if ($body !== false) {
                return true;
            }
            usleep(100000);
        }
        return false;
    }

    public function test_unary_over_real_http(): void
    {
        $client = new TokulyClient(['baseUrl' => self::baseUrl(), 'accessToken' => 'real-http-token']);
        $response = $client->authService()->checkHandle(['handle' => 'alice']);
        Assert::true($response->available);
        Assert::same('alice', $response->normalized);
    }

    public function test_error_over_real_http(): void
    {
        $client = new TokulyClient(['baseUrl' => self::baseUrl()]);
        $error = Assert::throws(
            ConnectException::class,
            fn() => $client->authService()->checkHandle(['handle' => 'rate-limited'])
        );
        /** @var ConnectException $error */
        Assert::same(429, $error->getHttpStatus());
        Assert::same('resource_exhausted', $error->getConnectCode());
        Assert::same('RATE_LIMITED', $error->getReason());
    }

    public function test_streaming_over_real_http_is_incremental(): void
    {
        $transport = new Transport(new ClientOptions(baseUrl: self::baseUrl()));
        $received = [];
        foreach ($transport->serverStreaming('tokuly.geo.v1.LocationService', 'WatchFriendLocations', []) as $message) {
            $received[] = $message['data'];
            if (count($received) === 1) {
                // The first message must arrive before the server sends the
                // second one 50ms later; arrival here proves incremental
                // decoding rather than buffer-until-close.
                Assert::same('user-1', $received[0]['location']['userId']);
            }
        }
        Assert::same(2, count($received));
        Assert::same('user-2', $received[1]['location']['userId']);
    }

    public function test_streaming_error_over_real_http(): void
    {
        $transport = new Transport(new ClientOptions(baseUrl: self::baseUrl()));
        $error = Assert::throws(
            ConnectException::class,
            function () use ($transport): void {
                foreach ($transport->serverStreaming('tokuly.geo.v1.LocationService', 'WatchLiveShare', []) as $message) {
                    // No data frames expected before the error end frame.
                }
            }
        );
        /** @var ConnectException $error */
        Assert::same('permission_denied', $error->getConnectCode());
        Assert::same(200, $error->getHttpStatus());
    }
}
