<?php

declare(strict_types=1);

namespace Tokuly\Sdk\Tests\Support;

use Tokuly\Sdk\Http\HttpResponse;
use Tokuly\Sdk\Http\StreamChunk;
use Tokuly\Sdk\Http\StreamHead;

/**
 * In-process HTTP double for tests. Script expectations per RPC path and
 * serves canned responses, including server-streaming envelope byte streams
 * that can be split into arbitrary chunks to exercise incremental parsing.
 */
final class MockHttpHandler implements \Tokuly\Sdk\Http\HttpHandlerInterface
{
    /** @var list<array{method:string,url:string,headers:array<string,string>,body:string}> */
    public array $requests = [];

    /** @var array<string, callable|array> path => responder */
    private array $routes = [];

    /** @param callable|array $responder array{status,headers,body|bodyText|stream} or fn($request): array */
    public function on(string $path, callable|array $responder): void
    {
        $this->routes[$path] = $responder;
    }

    public function send(string $method, string $url, array $headers, string $body): HttpResponse
    {
        $this->requests[] = ['method' => $method, 'url' => $url, 'headers' => $this->normalize($headers), 'body' => $body];
        $response = $this->respond($url, $headers, $body);
        if (isset($response['stream'])) {
            throw new \LogicException('streaming responder used for unary send() at ' . $url);
        }
        return new HttpResponse($response['status'], $response['headers'], $response['body']);
    }

    public function stream(string $method, string $url, array $headers, string $body): iterable
    {
        $this->requests[] = ['method' => $method, 'url' => $url, 'headers' => $this->normalize($headers), 'body' => $body];
        $response = $this->respond($url, $headers, $body);
        yield new StreamHead($response['status'], $response['headers']);
        if (isset($response['stream'])) {
            $chunks = $this->splitBytes($response['stream'], $response['chunkSizes'] ?? [7, 3, 1024]);
            foreach ($chunks as $chunk) {
                yield new StreamChunk($chunk);
            }
            return;
        }
        if (($response['body'] ?? '') !== '') {
            yield new StreamChunk($response['body']);
        }
    }

    /** @return array{status:int, headers:array<string,string>, body:string, stream?:string, chunkSizes?:list<int>} */
    private function respond(string $url, array $headers, string $body): array
    {
        $path = (string) parse_url($url, PHP_URL_PATH);
        // Strip the "/service/Method" suffix to find the route path when a
        // base URL with a path prefix is used.
        $candidates = [$path];
        if (substr_count($path, '/') > 2) {
            $candidates[] = '/' . implode('/', array_slice(explode('/', $path), -2));
        }
        foreach ($candidates as $candidate) {
            if (isset($this->routes[$candidate])) {
                $responder = $this->routes[$candidate];
                $request = ['url' => $url, 'headers' => $headers, 'body' => $body];
                $response = is_callable($responder) ? $responder($request) : $responder;
                return $this->normalizeResponse($response);
            }
        }
        throw new \LogicException('no mock route for ' . $path);
    }

    /** @param array<string,mixed> $response */
    private function normalizeResponse(array $response): array
    {
        $headers = [];
        foreach (($response['headers'] ?? []) as $name => $value) {
            $headers[strtolower((string) $name)] = (string) $value;
        }
        if (!isset($headers['content-type'])) {
            $headers['content-type'] = isset($response['stream']) ? 'application/connect+json' : 'application/json';
        }
        $body = '';
        if (array_key_exists('body', $response)) {
            $body = is_string($response['body']) ? $response['body'] : (string) json_encode($response['body']);
        } elseif (array_key_exists('bodyText', $response)) {
            $body = (string) $response['bodyText'];
        }
        return [
            'status' => (int) ($response['status'] ?? 200),
            'headers' => $headers,
            'body' => $body,
            'stream' => $response['stream'] ?? null,
            'chunkSizes' => $response['chunkSizes'] ?? null,
        ];
    }

    /** @param array<string,string> $headers */
    private function normalize(array $headers): array
    {
        $out = [];
        foreach ($headers as $name => $value) {
            $out[strtolower((string) $name)] = (string) $value;
        }
        return $out;
    }

    /** @param list<int> $sizes */
    private function splitBytes(string $bytes, array $sizes): array
    {
        $chunks = [];
        $offset = 0;
        $i = 0;
        $length = strlen($bytes);
        while ($offset < $length) {
            $size = $sizes[$i % count($sizes)];
            $chunks[] = substr($bytes, $offset, $size);
            $offset += $size;
            $i++;
        }
        return $chunks;
    }

    /** @return array{method:string,url:string,headers:array<string,string>,body:string}|null */
    public function lastRequest(): ?array
    {
        return $this->requests === [] ? null : end($this->requests);
    }
}
