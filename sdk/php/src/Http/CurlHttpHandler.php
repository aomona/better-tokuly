<?php

declare(strict_types=1);

namespace Tokuly\Sdk\Http;

use Tokuly\Sdk\Errors\TokulyException;

/**
 * cURL-based HTTP handler (requires ext-curl).
 *
 * Unary calls buffer the full body. Streaming calls use a `curl_multi`
 * pump loop and yield each body chunk as soon as it arrives, so messages
 * are decoded incrementally without waiting for stream completion.
 */
final class CurlHttpHandler implements HttpHandlerInterface
{
    public function __construct(
        private readonly ?int $timeoutMs = null,
    ) {
    }

    public function send(string $method, string $url, array $headers, string $body): HttpResponse
    {
        $handle = $this->createHandle($method, $url, $headers, $body, null);
        $responseHeaders = [];
        curl_setopt($handle, CURLOPT_HEADERFUNCTION, function ($ch, string $line) use (&$responseHeaders): int {
            $this->collectHeader($line, $responseHeaders);
            return strlen($line);
        });
        curl_setopt($handle, CURLOPT_RETURNTRANSFER, true);
        $responseBody = curl_exec($handle);
        if ($responseBody === false) {
            $error = curl_error($handle);
            $errno = curl_errno($handle);
            curl_close($handle);
            throw new TokulyException("HTTP request failed: {$error} (cURL error {$errno})", $errno);
        }
        $status = (int) curl_getinfo($handle, CURLINFO_HTTP_CODE);
        curl_close($handle);
        return new HttpResponse($status, $responseHeaders, (string) $responseBody);
    }

    public function stream(string $method, string $url, array $headers, string $body): iterable
    {
        $buffer = '';
        $responseHeaders = [];
        $headSent = false;
        $handle = $this->createHandle($method, $url, $headers, $body, function ($ch, string $chunk) use (&$buffer): int {
            $buffer .= $chunk;
            return strlen($chunk);
        });
        curl_setopt($handle, CURLOPT_HEADERFUNCTION, function ($ch, string $line) use (&$responseHeaders): int {
            $this->collectHeader($line, $responseHeaders);
            return strlen($line);
        });

        $multi = curl_multi_init();
        curl_multi_add_handle($multi, $handle);
        try {
            $running = 0;
            do {
                $status = curl_multi_exec($multi, $running);
                while ($info = curl_multi_info_read($multi)) {
                    if (isset($info['result']) && $info['result'] !== CURLE_OK) {
                        throw new TokulyException(
                            'HTTP stream failed: ' . curl_error($handle) . ' (cURL error ' . $info['result'] . ')',
                            (int) $info['result']
                        );
                    }
                }
                if ($buffer !== '') {
                    if (!$headSent) {
                        yield new StreamHead((int) curl_getinfo($handle, CURLINFO_HTTP_CODE), $responseHeaders);
                        $headSent = true;
                    }
                    $chunk = $buffer;
                    $buffer = '';
                    yield new StreamChunk($chunk);
                }
                if ($running) {
                    $select = curl_multi_select($multi, 1.0);
                    if ($select === -1) {
                        usleep(1000);
                    }
                }
            } while ($running || $status === CURLM_CALL_MULTI_PERFORM);
            if ($buffer !== '') {
                if (!$headSent) {
                    yield new StreamHead((int) curl_getinfo($handle, CURLINFO_HTTP_CODE), $responseHeaders);
                    $headSent = true;
                }
                yield new StreamChunk($buffer);
            }
            if (!$headSent) {
                yield new StreamHead((int) curl_getinfo($handle, CURLINFO_HTTP_CODE), $responseHeaders);
            }
        } finally {
            curl_multi_remove_handle($multi, $handle);
            curl_multi_close($multi);
            curl_close($handle);
        }
    }

    /**
     * @param array<string,string> $headers
     * @return resource|\CurlHandle
     */
    private function createHandle(string $method, string $url, array $headers, string $body, ?callable $writeFn)
    {
        $handle = curl_init();
        if ($handle === false) {
            throw new TokulyException('failed to initialize cURL');
        }
        $headerLines = [];
        foreach ($headers as $name => $value) {
            $headerLines[] = "{$name}: {$value}";
        }
        curl_setopt($handle, CURLOPT_URL, $url);
        curl_setopt($handle, CURLOPT_CUSTOMREQUEST, $method);
        curl_setopt($handle, CURLOPT_HTTPHEADER, $headerLines);
        curl_setopt($handle, CURLOPT_POSTFIELDS, $body);
        curl_setopt($handle, CURLOPT_FOLLOWLOCATION, false);
        curl_setopt($handle, CURLOPT_FAILONERROR, false);
        if ($this->timeoutMs !== null && $this->timeoutMs > 0) {
            curl_setopt($handle, CURLOPT_TIMEOUT_MS, $this->timeoutMs);
            curl_setopt($handle, CURLOPT_CONNECTTIMEOUT_MS, min($this->timeoutMs, 10000));
        }
        if ($writeFn !== null) {
            curl_setopt($handle, CURLOPT_WRITEFUNCTION, $writeFn);
        }
        return $handle;
    }

    /** @param array<string,string> $collected */
    private function collectHeader(string $line, array &$collected): void
    {
        $line = trim($line);
        if ($line === '' || !str_contains($line, ':')) {
            return;
        }
        [$name, $value] = explode(':', $line, 2);
        $collected[strtolower(trim($name))] = trim($value);
    }
}
