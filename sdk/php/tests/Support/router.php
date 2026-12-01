<?php

declare(strict_types=1);

/**
 * Router for the localhost integration test (CurlHandlerTest).
 * Run via: php -S 127.0.0.1:<port> tests/Support/router.php
 */

$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);

function readRequestBody(): string
{
    return (string) file_get_contents('php://input');
}

if ($path === '/tokuly.identity.v1.AuthService/CheckHandle') {
    $body = json_decode(readRequestBody(), true);
    header('Content-Type: application/json');
    if (($body['handle'] ?? '') === 'rate-limited') {
        http_response_code(429);
        header('X-Tokuly-Error: RATE_LIMITED');
        echo json_encode([
            'code' => 'resource_exhausted',
            'message' => 'too many handle checks',
            'details' => [['type' => 'google.protobuf.StringValue', 'value' => 'RATE_LIMITED']],
        ]);
        return;
    }
    echo json_encode(['available' => true, 'normalized' => $body['handle'] ?? '']);
    return;
}

if ($path === '/tokuly.geo.v1.LocationService/WatchFriendLocations') {
    header('Content-Type: application/connect+json');
    $frame = static function (int $flags, string $payload): void {
        echo chr($flags) . pack('N', strlen($payload)) . $payload;
    };
    $frame(0, json_encode(['location' => ['userId' => 'user-1']]));
    if (function_exists('ob_flush')) {
        ob_flush();
    }
    flush();
    usleep(50000);
    $frame(0, json_encode(['location' => ['userId' => 'user-2']]));
    $frame(2, json_encode(['metadata' => new stdClass()]));
    return;
}

if ($path === '/tokuly.geo.v1.LocationService/WatchLiveShare') {
    header('Content-Type: application/connect+json');
    $payload = json_encode(['error' => ['code' => 'permission_denied', 'message' => 'location sharing is disabled']]);
    echo chr(2) . pack('N', strlen($payload)) . $payload;
    return;
}

if ($path === '/__health') {
    header('Content-Type: application/json');
    echo '{}';
    return;
}

http_response_code(404);
header('Content-Type: application/json');
echo json_encode(['code' => 'not_found', 'message' => 'no route for ' . $path]);
