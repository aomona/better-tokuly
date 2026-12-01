import Foundation

/// The error thrown for every failed Tokuly RPC.
///
/// Connect errors are surfaced as thrown errors (never as normal return
/// values), following Swift conventions. Every field the SDK contract requires
/// is preserved:
///
/// - `httpStatus`: the HTTP status code.
/// - `code`: the Connect error code (e.g. `"resource_exhausted"`).
///   Non-Connect failures (gateway HTML/text bodies, transport errors) use a
///   synthetic code; see ``TokulyError/Code``.
/// - `message`: the human-readable Connect message, or the raw body excerpt
///   when the body is not Connect JSON.
/// - `details`: the Connect `details` array, kept as decoded
///   ``TokulyValue`` entries (typically `{ "type": ..., "value": ... }`).
/// - `headers`: all response headers, keyed by lowercased name.
/// - `tokulyReason`: the machine-readable `x-tokuly-error` header when present.
/// - `rawBody`: the raw response text when the body is not JSON, so nothing is
///   lost for non-JSON gateway errors.
public struct TokulyError: Error, Sendable, LocalizedError, CustomStringConvertible {
    /// Synthetic codes for failures that carry no Connect `code`.
    public enum Code {
        /// HTTP transport-level failure with no usable response.
        public static let transport = "transport_error"
        /// The response body was not JSON (e.g. a proxy `text/plain` page).
        public static let nonJSONBody = "unknown"
        /// The response claimed to be JSON but could not be decoded.
        public static let invalidJSON = "invalid_response"
        /// A server-streaming end frame carried no usable error object.
        public static let streamError = "unknown"
    }

    /// HTTP status code, or `0` when no HTTP response was received.
    public let httpStatus: Int
    /// Connect error code (e.g. `"permission_denied"`), or a synthetic code.
    public let code: String
    /// Human-readable message.
    public let message: String
    /// Connect `details` entries, preserved verbatim.
    public let details: [TokulyValue]
    /// Response headers keyed by lowercased field name.
    public let headers: [String: String]
    /// Machine-readable reason from the `x-tokuly-error` header, if present.
    public let tokulyReason: String?
    /// Raw body text for non-JSON error bodies; `nil` for Connect JSON errors.
    public let rawBody: String?

    public init(
        httpStatus: Int,
        code: String,
        message: String,
        details: [TokulyValue] = [],
        headers: [String: String] = [:],
        tokulyReason: String? = nil,
        rawBody: String? = nil
    ) {
        self.httpStatus = httpStatus
        self.code = code
        self.message = message
        self.details = details
        self.headers = headers
        self.tokulyReason = tokulyReason
        self.rawBody = rawBody
    }

    public var errorDescription: String? { description }

    public var description: String {
        "TokulyError(status: \(httpStatus), code: \(code), message: \(message))"
    }

    /// Builds the error for a failed HTTP response with `data` as its body.
    static func fromResponse(
        status: Int,
        headers: [String: String],
        data: Data
    ) -> TokulyError {
        let reason = headers["x-tokuly-error"]
        if let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
           let code = object["code"] as? String,
           let message = object["message"] as? String
        {
            let details: [TokulyValue]
            if let rawDetails = object["details"] as? [Any],
               let detailsData = try? JSONSerialization.data(withJSONObject: rawDetails),
               let decoded = try? TokulyValue.decode(from: detailsData),
               let array = decoded.arrayValue
            {
                details = array
            } else {
                details = []
            }
            return TokulyError(
                httpStatus: status,
                code: code,
                message: message,
                details: details,
                headers: headers,
                tokulyReason: reason
            )
        }
        let text = String(data: data, encoding: .utf8) ?? ""
        return TokulyError(
            httpStatus: status,
            code: Code.nonJSONBody,
            message: text.isEmpty ? "HTTP \(status)" : text,
            headers: headers,
            tokulyReason: reason,
            rawBody: text.isEmpty ? nil : text
        )
    }

    /// Wraps a transport-level failure (DNS, TLS, connection refused, ...).
    static func transportError(_ error: Error) -> TokulyError {
        TokulyError(
            httpStatus: 0,
            code: Code.transport,
            message: (error as NSError).localizedDescription
        )
    }

    /// Reports a response body that cannot be decoded as the expected shape.
    static func decodingError(_ message: String, headers: [String: String] = [:]) -> TokulyError {
        TokulyError(httpStatus: 0, code: Code.invalidJSON, message: message, headers: headers)
    }
}
