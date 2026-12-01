<?php

declare(strict_types=1);

namespace Tokuly\Sdk\Tests;

use Tokuly\Sdk\ClientOptions;
use Tokuly\Sdk\ConnectEnvelope;
use Tokuly\Sdk\Errors\ConnectException;
use Tokuly\Sdk\TokulyClient;
use Tokuly\Sdk\Transport;
use Tokuly\Sdk\Tests\Support\Assert;
use Tokuly\Sdk\Tests\Support\MockHttpHandler;

/**
 * Language-neutral contract vectors (`sdk/contract/cases.json`) replayed
 * against the PHP transport through an in-process HTTP double:
 *
 * - request path is `{service}/{method}`
 * - Connect headers and bearer token are sent
 * - protoJSON lowerCamelCase is preserved
 * - nested messages, enums, repeated fields, int64, bytes, Timestamps and
 *   oneofs round-trip through the schema
 * - success bodies decode; error status/code/message/details/reason persist
 * - server-streaming data/end/error frames decode incrementally
 */
final class ContractVectorsTest
{
    /** @var array<string,mixed> */
    private array $document;

    public function __construct()
    {
        $this->document = json_decode(
            (string) file_get_contents(dirname(__DIR__, 2) . '/contract/cases.json'),
            true,
            512,
            \JSON_THROW_ON_ERROR
        );
    }

    /** @return list<array<string,mixed>> */
    private function cases(): array
    {
        return $this->document['cases'];
    }

    private function transport(MockHttpHandler $mock): Transport
    {
        $options = new ClientOptions(
            baseUrl: 'http://contract.invalid',
            accessToken: 'contract-token',
            clientPlatform: 'php-contract-test',
        );
        return new Transport($options, $mock);
    }

    private function registerCase(MockHttpHandler $mock, array $case): void
    {
        $mock->on($case['request']['path'], function () use ($case): array {
            $response = $case['response'];
            if (isset($response['stream'])) {
                $bytes = '';
                foreach ($response['stream']['messages'] ?? [] as $message) {
                    $bytes .= ConnectEnvelope::encodeData((string) json_encode($message));
                }
                $end = $response['stream']['end'] ?? [];
                $bytes .= ConnectEnvelope::encodeEnd(is_array($end) ? $end : []);
                return [
                    'status' => $response['status'],
                    'headers' => $response['headers'],
                    'stream' => $bytes,
                    'chunkSizes' => [3, 11, 2, 1024],
                ];
            }
            if (array_key_exists('bodyText', $response)) {
                return ['status' => $response['status'], 'headers' => $response['headers'], 'bodyText' => $response['bodyText']];
            }
            return ['status' => $response['status'], 'headers' => $response['headers'], 'body' => $response['body'] ?? []];
        });
    }

    private function findCase(string $id): array
    {
        foreach ($this->cases() as $case) {
            if ($case['id'] === $id) {
                return $case;
            }
        }
        throw new \LogicException("contract case missing: {$id}");
    }

    public function test_all_contract_cases_run(): void
    {
        $ids = array_map(fn($case) => $case['id'], $this->cases());
        sort($ids);
        Assert::equal(
            [
                'auth-capabilities-success',
                'block-sender-oneof',
                'connect-error',
                'cut-out-subject-bytes',
                'follow-prefs-int64',
                'non-json-error',
                'sign-in-nested-scalars',
                'update-space-well-known-types',
                'watch-friend-locations-stream',
                'watch-friend-locations-stream-error',
            ],
            $ids
        );
    }

    public function test_unary_success_vectors(): void
    {
        foreach (['auth-capabilities-success', 'sign-in-nested-scalars', 'update-space-well-known-types', 'follow-prefs-int64', 'cut-out-subject-bytes', 'block-sender-oneof'] as $id) {
            $case = $this->findCase($id);
            $mock = new MockHttpHandler();
            $this->registerCase($mock, $case);
            $result = $this->transport($mock)->unary($case['request']['service'], $case['request']['method'], $case['request']['body']);
            Assert::equal($case['response']['body'] ?? [], $result['data'], $id);
            $outgoing = $mock->lastRequest();
            Assert::same('POST', $outgoing['method'], $id);
            Assert::same('http://contract.invalid' . $case['request']['path'], $outgoing['url'], $id);
            Assert::equal($case['request']['body'] ?? [], json_decode($outgoing['body'], true), $id . ' body');
        }
    }

    public function test_connect_headers_and_bearer_token(): void
    {
        $case = $this->findCase('auth-capabilities-success');
        $mock = new MockHttpHandler();
        $this->registerCase($mock, $case);
        $this->transport($mock)->unary($case['request']['service'], $case['request']['method'], $case['request']['body']);
        $headers = $mock->lastRequest()['headers'];
        foreach (($case['expect']['requiredRequestHeaders'] ?? []) as $name => $value) {
            Assert::same($value, $headers[strtolower($name)] ?? null, "header {$name}");
        }
    }

    public function test_stream_request_headers(): void
    {
        $case = $this->findCase('watch-friend-locations-stream');
        $mock = new MockHttpHandler();
        $this->registerCase($mock, $case);
        $messages = iterator_to_array(
            $this->transport($mock)->serverStreaming($case['request']['service'], $case['request']['method'], $case['request']['body']),
            false
        );
        Assert::same(2, count($messages));
        $headers = $mock->lastRequest()['headers'];
        foreach (($case['expect']['requiredRequestHeaders'] ?? []) as $name => $value) {
            Assert::same($value, $headers[strtolower($name)] ?? null, "header {$name}");
        }
    }

    public function test_connect_error_preserves_everything(): void
    {
        $case = $this->findCase('connect-error');
        $mock = new MockHttpHandler();
        $this->registerCase($mock, $case);
        $error = Assert::throws(
            ConnectException::class,
            fn() => $this->transport($mock)->unary($case['request']['service'], $case['request']['method'], $case['request']['body']),
            $case['id']
        );
        Assert::instanceOf(ConnectException::class, $error);
        /** @var ConnectException $error */
        Assert::same(429, $error->getHttpStatus());
        Assert::same('resource_exhausted', $error->getConnectCode());
        Assert::same('too many handle checks', $error->getErrorMessage());
        Assert::same('RATE_LIMITED', $error->getReason());
        Assert::true($error->isConnectError());
        $details = $error->getDetails();
        Assert::same('google.protobuf.StringValue', $details[0]['type']);
        Assert::same('RATE_LIMITED', $details[0]['value']);
        Assert::same('RATE_LIMITED', $error->getHeaders()['x-tokuly-error']);
    }

    public function test_non_json_gateway_error_keeps_raw_body(): void
    {
        $case = $this->findCase('non-json-error');
        $mock = new MockHttpHandler();
        $this->registerCase($mock, $case);
        $error = Assert::throws(
            ConnectException::class,
            fn() => $this->transport($mock)->unary($case['request']['service'], $case['request']['method'], $case['request']['body']),
            $case['id']
        );
        /** @var ConnectException $error */
        Assert::same(502, $error->getHttpStatus());
        Assert::null($error->getConnectCode());
        Assert::same('bad gateway', $error->getRawBody());
    }

    public function test_server_streaming_success(): void
    {
        $case = $this->findCase('watch-friend-locations-stream');
        $mock = new MockHttpHandler();
        $this->registerCase($mock, $case);
        $messages = iterator_to_array(
            $this->transport($mock)->serverStreaming($case['request']['service'], $case['request']['method'], $case['request']['body']),
            false
        );
        Assert::same($case['expect']['messageCount'], count($messages));
        Assert::same('user-1', $messages[0]['data']['location']['userId']);
        Assert::same('user-2', $messages[1]['data']['location']['userId']);
    }

    public function test_server_streaming_end_error(): void
    {
        $case = $this->findCase('watch-friend-locations-stream-error');
        $mock = new MockHttpHandler();
        $this->registerCase($mock, $case);
        $transport = $this->transport($mock);
        $error = Assert::throws(
            ConnectException::class,
            function () use ($transport, $case): void {
                foreach ($transport->serverStreaming($case['request']['service'], $case['request']['method'], $case['request']['body']) as $message) {
                    // The stream carries no data frames before the error end frame.
                }
            },
            $case['id']
        );
        /** @var ConnectException $error */
        Assert::same('permission_denied', $error->getConnectCode());
        Assert::same('location sharing is disabled', $error->getErrorMessage());
    }

    public function test_typed_client_end_to_end(): void
    {
        $mock = new MockHttpHandler();
        $mock->on('/tokuly.identity.v1.AuthService/CheckHandle', [
            'status' => 200,
            'headers' => ['content-type' => 'application/json'],
            'body' => ['available' => true, 'normalized' => 'alice'],
        ]);
        $client = new TokulyClient([
            'baseUrl' => 'https://api.example.test/',
            'accessToken' => 'token-123',
            'clientPlatform' => 'php-test',
            'httpHandler' => $mock,
        ]);
        $response = $client->authService()->checkHandle(['handle' => 'alice']);
        Assert::true($response->available);
        Assert::same('alice', $response->normalized);

        $outgoing = $mock->lastRequest();
        Assert::same('https://api.example.test/tokuly.identity.v1.AuthService/CheckHandle', $outgoing['url']);
        Assert::same('Bearer token-123', $outgoing['headers']['authorization']);
        Assert::same('php-test', $outgoing['headers']['x-tokuly-client']);
        Assert::same('1', $outgoing['headers']['connect-protocol-version']);
        Assert::equal(['handle' => 'alice'], json_decode($outgoing['body'], true));
    }

    public function test_token_provider_is_called_per_request(): void
    {
        $mock = new MockHttpHandler();
        $mock->on('/tokuly.identity.v1.AuthService/GetAuthCapabilities', [
            'status' => 200,
            'headers' => [],
            'body' => ['capabilities' => ['passkeysAvailable' => true]],
        ]);
        $calls = 0;
        $client = new TokulyClient([
            'baseUrl' => 'http://contract.invalid',
            'accessToken' => function () use (&$calls): ?string {
                $calls++;
                return 'dynamic-token';
            },
            'httpHandler' => $mock,
        ]);
        $client->authService()->getAuthCapabilities([]);
        $client->authService()->getAuthCapabilities([]);
        Assert::same(2, $calls);
        Assert::same('Bearer dynamic-token', $mock->lastRequest()['headers']['authorization']);
    }

    public function test_escape_hatch_call(): void
    {
        $mock = new MockHttpHandler();
        $this->registerCase($mock, $this->findCase('sign-in-nested-scalars'));
        $client = new TokulyClient(['baseUrl' => 'http://contract.invalid', 'accessToken' => 't', 'httpHandler' => $mock]);
        $result = $client->call('tokuly.identity.v1.AuthService', 'SignIn', ['identifier' => 'alice']);
        Assert::same('access-token', $result['data']['accessToken']);
    }
}
