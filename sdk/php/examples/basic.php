<?php

declare(strict_types=1);

/**
 * Tokuly PHP SDK — minimal example.
 *
 * Offline demo (default): runs against an in-process stub, no network and no
 * credentials needed:
 *
 *   php examples/basic.php
 *
 * Live call (requires a Tokuly API base URL and access token):
 *
 *   TOKULY_BASE_URL=https://api.tokuly.com TOKULY_ACCESS_TOKEN=<token> php examples/basic.php
 */

require __DIR__ . '/../tests/bootstrap.php';

use Tokuly\Sdk\Http\HttpResponse;
use Tokuly\Sdk\Http\StreamChunk;
use Tokuly\Sdk\Http\StreamHead;
use Tokuly\Sdk\ConnectEnvelope;
use Tokuly\Sdk\TokulyClient;
use Tokuly\Sdk\Tests\Support\MockHttpHandler;

$baseUrl = getenv('TOKULY_BASE_URL') ?: null;
$token = getenv('TOKULY_ACCESS_TOKEN') ?: null;

if ($baseUrl !== null) {
    // --- Live mode ---------------------------------------------------------
    $tokuly = new TokulyClient([
        'baseUrl' => $baseUrl,
        'accessToken' => $token,
        'clientPlatform' => 'php-example',
        'timeoutMs' => 10000,
    ]);
} else {
    // --- Offline demo mode -------------------------------------------------
    $mock = new MockHttpHandler();
    $mock->on('/tokuly.identity.v1.AuthService/CheckHandle', function (array $request): array {
        $body = json_decode($request['body'], true);
        if (($body['handle'] ?? '') === 'rate-limited') {
            return [
                'status' => 429,
                'headers' => ['content-type' => 'application/json', 'x-tokuly-error' => 'RATE_LIMITED'],
                'body' => ['code' => 'resource_exhausted', 'message' => 'too many handle checks'],
            ];
        }
        return [
            'status' => 200,
            'headers' => ['content-type' => 'application/json'],
            'body' => ['available' => true, 'normalized' => 'alice'],
        ];
    });
    $mock->on('/tokuly.geo.v1.LocationService/WatchFriendLocations', function (): array {
        $stream = ConnectEnvelope::encodeData(json_encode(['location' => ['userId' => 'user-1']]))
            . ConnectEnvelope::encodeData(json_encode(['location' => ['userId' => 'user-2']]))
            . ConnectEnvelope::encodeEnd(['metadata' => []]);
        return ['status' => 200, 'headers' => ['content-type' => 'application/connect+json'], 'stream' => $stream];
    });
    $tokuly = new TokulyClient([
        'baseUrl' => 'https://api.tokuly.com',
        'accessToken' => 'example-token',
        'clientPlatform' => 'php-example',
        'httpHandler' => $mock,
    ]);
    echo "(offline demo; set TOKULY_BASE_URL / TOKULY_ACCESS_TOKEN for a live call)\n";
}

// 1. Unary RPC with a typed client and typed response.
$handle = $tokuly->authService()->checkHandle(['handle' => 'alice']);
printf("handle available: %s (normalized: %s)\n", $handle->available ? 'yes' : 'no', $handle->normalized);

// 2. Same call through the generic escape hatch (plain protoJSON arrays).
$result = $tokuly->call('tokuly.identity.v1.AuthService', 'CheckHandle', ['handle' => 'alice']);
printf("escape hatch: %s\n", json_encode($result['data']));

// 3. Server-streaming RPC: messages arrive incrementally via a generator.
echo "watching friend locations:\n";
foreach ($tokuly->locationService()->watchFriendLocations([]) as $event) {
    printf("  - user: %s\n", $event->location?->user_id ?? '(unknown)');
}

// 4. Connect errors keep status/code/message/details/reason.
try {
    $tokuly->call('tokuly.identity.v1.AuthService', 'CheckHandle', ['handle' => 'rate-limited']);
} catch (\Tokuly\Sdk\Errors\ConnectException $e) {
    printf(
        "error: http=%d code=%s message=%s reason=%s\n",
        $e->getHttpStatus(),
        var_export($e->getConnectCode(), true),
        $e->getErrorMessage(),
        var_export($e->getReason(), true)
    );
}
