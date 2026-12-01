<?php

declare(strict_types=1);

namespace Tokuly\Sdk\Errors;

/**
 * A Connect-protocol error (or a non-JSON gateway failure).
 *
 * Preserves everything a caller needs for mechanical branching:
 * HTTP status, Connect `code`/`message`/`details`, response headers,
 * the `x-tokuly-error` machine-readable reason, and raw bodies for non-JSON
 * error responses.
 */
class ConnectException extends TokulyException
{
    private int $httpStatus;
    private ?string $errorCode;
    /** @var array<int, array<string,mixed>|mixed> */
    private array $errorDetails;
    private ?string $errorReason;
    /** @var array<string,string> */
    private array $responseHeaders;
    private ?string $rawErrorBody;

    /**
     * @param array<int, array<string,mixed>|mixed> $details Decoded Connect error details
     * @param array<string,string> $headers Lower-cased response headers
     */
    public function __construct(
        int $httpStatus,
        ?string $code,
        string $message,
        array $details = [],
        ?string $reason = null,
        array $headers = [],
        ?string $rawBody = null,
        ?\Throwable $previous = null,
    ) {
        parent::__construct($message !== '' ? $message : ('request failed with HTTP ' . $httpStatus), 0, $previous);
        $this->httpStatus = $httpStatus;
        $this->errorCode = $code;
        $this->errorDetails = $details;
        $this->errorReason = $reason;
        $this->responseHeaders = $headers;
        $this->rawErrorBody = $rawBody;
    }

    public function getHttpStatus(): int
    {
        return $this->httpStatus;
    }

    /** Connect error code, e.g. `resource_exhausted` (null for non-JSON gateway errors). */
    public function getConnectCode(): ?string
    {
        return $this->errorCode;
    }

    public function getErrorMessage(): string
    {
        return $this->getMessage();
    }

    /** Decoded Connect error `details` payloads. */
    public function getDetails(): array
    {
        return $this->errorDetails;
    }

    /** Machine-readable reason from the `x-tokuly-error` response header, if present. */
    public function getReason(): ?string
    {
        return $this->errorReason;
    }

    /** @return array<string,string> Lower-cased response headers. */
    public function getHeaders(): array
    {
        return $this->responseHeaders;
    }

    /** Raw response body for non-JSON error responses, otherwise null. */
    public function getRawBody(): ?string
    {
        return $this->rawErrorBody;
    }

    public function isConnectError(): bool
    {
        return $this->errorCode !== null;
    }
}
