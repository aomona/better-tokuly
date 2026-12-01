import Foundation

/// A JSON-compatible value used for protoJSON (Connect JSON) request and
/// response bodies.
///
/// The Tokuly API speaks protoJSON over the Connect protocol: field names are
/// lowerCamelCase, `int64` values are JSON strings, `bytes` values are base64
/// strings, `google.protobuf.Timestamp` values are RFC 3339 strings, and enums
/// are transmitted by their string names. ``TokulyValue`` preserves all of
/// these representations exactly (notably it never coerces `"3600"` into
/// `3600`), so no schema information is lost on the wire.
///
/// When the full `protoc-gen-swift` codegen is adopted (see
/// `Scripts/generate-protos.sh`), generated message structs will replace this
/// dynamic model for statically typed fields. Until then every RPC is callable
/// through this type without hand-written per-message wrappers.
public enum TokulyValue: Sendable, Hashable, Codable {
    case null
    case bool(Bool)
    case number(Double)
    case string(String)
    case array([TokulyValue])
    case object([String: TokulyValue])

    public init(from decoder: Decoder) throws {
        let container = try decoder.singleValueContainer()
        if container.decodeNil() {
            self = .null
        } else if let value = try? container.decode(Bool.self) {
            self = .bool(value)
        } else if let value = try? container.decode(Double.self) {
            self = .number(value)
        } else if let value = try? container.decode(String.self) {
            self = .string(value)
        } else if let value = try? container.decode([TokulyValue].self) {
            self = .array(value)
        } else {
            self = .object(try container.decode([String: TokulyValue].self))
        }
    }

    public func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        switch self {
        case .null:
            try container.encodeNil()
        case .bool(let value):
            try container.encode(value)
        case .number(let value):
            try container.encode(value)
        case .string(let value):
            try container.encode(value)
        case .array(let value):
            try container.encode(value)
        case .object(let value):
            try container.encode(value)
        }
    }

    // MARK: - Accessors

    public var isNull: Bool {
        if case .null = self { return true }
        return false
    }

    public var boolValue: Bool? {
        if case .bool(let value) = self { return value }
        return nil
    }

    /// Numeric payloads. Note that protoJSON `int64` fields arrive as
    /// ``string`` values (e.g. `"3600"`); use ``stringValue`` for those.
    public var doubleValue: Double? {
        if case .number(let value) = self { return value }
        return nil
    }

    public var stringValue: String? {
        if case .string(let value) = self { return value }
        return nil
    }

    public var arrayValue: [TokulyValue]? {
        if case .array(let value) = self { return value }
        return nil
    }

    public var objectValue: [String: TokulyValue]? {
        if case .object(let value) = self { return value }
        return nil
    }

    public subscript(key: String) -> TokulyValue {
        objectValue?[key] ?? .null
    }

    // MARK: - Data conversion

    public static func decode(from data: Data) throws -> TokulyValue {
        try JSONDecoder().decode(TokulyValue.self, from: data)
    }

    public func encode() throws -> Data {
        try JSONEncoder().encode(self)
    }
}

// MARK: - Literal ergonomics

extension TokulyValue: ExpressibleByNilLiteral {
    public init(nilLiteral: ()) { self = .null }
}

extension TokulyValue: ExpressibleByBooleanLiteral {
    public init(booleanLiteral value: Bool) { self = .bool(value) }
}

extension TokulyValue: ExpressibleByIntegerLiteral {
    public init(integerLiteral value: Int) { self = .number(Double(value)) }
}

extension TokulyValue: ExpressibleByFloatLiteral {
    public init(floatLiteral value: Double) { self = .number(value) }
}

extension TokulyValue: ExpressibleByStringLiteral {
    public init(stringLiteral value: String) { self = .string(value) }
}

extension TokulyValue: ExpressibleByArrayLiteral {
    public init(arrayLiteral elements: TokulyValue...) { self = .array(elements) }
}

extension TokulyValue: ExpressibleByDictionaryLiteral {
    public init(dictionaryLiteral elements: (String, TokulyValue)...) {
        self = .object(Dictionary(uniqueKeysWithValues: elements))
    }
}

/// A protoJSON message object: the request/response model for every RPC.
///
/// Keys are protoJSON lowerCamelCase field names, exactly as transmitted.
public typealias ProtoJSONObject = [String: TokulyValue]

extension Dictionary where Key == String, Value == TokulyValue {
    /// Encodes the object as a JSON document (`{}` when empty).
    public func jsonData() throws -> Data {
        try TokulyValue.object(self).encode()
    }

    /// Decodes a JSON document into an object. Empty bodies decode to `[:]`;
    /// a non-object top-level value throws ``TokulyError/decodingError(_:)``.
    public static func from(jsonData data: Data) throws -> ProtoJSONObject {
        if data.isEmpty { return [:] }
        let value = try TokulyValue.decode(from: data)
        guard let object = value.objectValue else {
            throw TokulyError.decodingError("expected a JSON object response body")
        }
        return object
    }
}
