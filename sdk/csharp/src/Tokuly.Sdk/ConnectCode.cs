namespace Tokuly.Sdk;

/// <summary>
/// Connect protocol error codes. Semantics match gRPC codes.
/// See https://connectrpc.com/docs/protocol/#error-codes.
/// </summary>
public enum ConnectCode
{
    Canceled,
    Unknown,
    InvalidArgument,
    DeadlineExceeded,
    NotFound,
    AlreadyExists,
    PermissionDenied,
    ResourceExhausted,
    FailedPrecondition,
    Aborted,
    OutOfRange,
    Unimplemented,
    Internal,
    Unavailable,
    DataLoss,
    Unauthenticated,
}

/// <summary>Conversions between <see cref="ConnectCode"/> and its wire names.</summary>
public static class ConnectCodeExtensions
{
    /// <summary>Converts a Connect wire code name (e.g. "resource_exhausted") to a <see cref="ConnectCode"/>.</summary>
    public static ConnectCode ParseConnectCode(string? wireName) => wireName switch
    {
        "canceled" => ConnectCode.Canceled,
        "unknown" => ConnectCode.Unknown,
        "invalid_argument" => ConnectCode.InvalidArgument,
        "deadline_exceeded" => ConnectCode.DeadlineExceeded,
        "not_found" => ConnectCode.NotFound,
        "already_exists" => ConnectCode.AlreadyExists,
        "permission_denied" => ConnectCode.PermissionDenied,
        "resource_exhausted" => ConnectCode.ResourceExhausted,
        "failed_precondition" => ConnectCode.FailedPrecondition,
        "aborted" => ConnectCode.Aborted,
        "out_of_range" => ConnectCode.OutOfRange,
        "unimplemented" => ConnectCode.Unimplemented,
        "internal" => ConnectCode.Internal,
        "unavailable" => ConnectCode.Unavailable,
        "data_loss" => ConnectCode.DataLoss,
        "unauthenticated" => ConnectCode.Unauthenticated,
        _ => ConnectCode.Unknown,
    };

    /// <summary>Converts a <see cref="ConnectCode"/> to its Connect wire name.</summary>
    public static string ToWireName(this ConnectCode code) => code switch
    {
        ConnectCode.Canceled => "canceled",
        ConnectCode.Unknown => "unknown",
        ConnectCode.InvalidArgument => "invalid_argument",
        ConnectCode.DeadlineExceeded => "deadline_exceeded",
        ConnectCode.NotFound => "not_found",
        ConnectCode.AlreadyExists => "already_exists",
        ConnectCode.PermissionDenied => "permission_denied",
        ConnectCode.ResourceExhausted => "resource_exhausted",
        ConnectCode.FailedPrecondition => "failed_precondition",
        ConnectCode.Aborted => "aborted",
        ConnectCode.OutOfRange => "out_of_range",
        ConnectCode.Unimplemented => "unimplemented",
        ConnectCode.Internal => "internal",
        ConnectCode.Unavailable => "unavailable",
        ConnectCode.DataLoss => "data_loss",
        ConnectCode.Unauthenticated => "unauthenticated",
        _ => "unknown",
    };

    /// <summary>
    /// Infers a Connect code from an HTTP status when the error body is missing
    /// or is not Connect JSON. Follows the Connect spec HTTP-to-code table.
    /// </summary>
    public static ConnectCode FromHttpStatus(int httpStatus) => httpStatus switch
    {
        400 => ConnectCode.Internal,
        401 => ConnectCode.Unauthenticated,
        403 => ConnectCode.PermissionDenied,
        404 => ConnectCode.Unimplemented,
        429 => ConnectCode.Unavailable,
        502 => ConnectCode.Unavailable,
        503 => ConnectCode.Unavailable,
        504 => ConnectCode.Unavailable,
        _ => ConnectCode.Unknown,
    };
}
