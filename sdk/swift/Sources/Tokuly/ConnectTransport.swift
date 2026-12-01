import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif

/// Connect-protocol transport over `URLSession`.
///
/// - Unary RPCs are `POST {baseURL}/{service}/{method}` with
///   `Content-Type: application/json` (protoJSON) and
///   `Connect-Protocol-Version: 1`.
/// - Server-streaming RPCs use the same path with
///   `Content-Type: application/connect+json`; the response body is a sequence
///   of newline-delimited JSON frames decoded **incrementally** as they arrive
///   (data frames are yielded, `{"metadata": ...}` terminates the stream, and
///   `{"error": {...}}` throws ``TokulyError``). The transport never buffers a
///   whole stream before yielding.
/// Unchecked `Sendable`: the only reference type stored is the `URLSession`,
/// which is used exclusively through its own thread-safe APIs.
final class ConnectTransport: @unchecked Sendable {
    private let options: TokulyClientOptions
    private let session: URLSession

    init(options: TokulyClientOptions) {
        self.options = options
        self.session = options.urlSession ?? URLSession(configuration: .default)
    }

    // MARK: - Request building

    func makeRequest(
        service: String,
        method: String,
        streaming: Bool,
        body: Data,
        token: String?
    ) -> URLRequest {
        let base = options.baseURL.hasSuffix("/")
            ? String(options.baseURL.dropLast())
            : options.baseURL
        let url = URL(string: "\(base)/\(service)/\(method)")!
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.httpBody = body
        request.timeoutInterval = options.timeoutSeconds
        request.setValue(
            streaming ? "application/connect+json" : "application/json",
            forHTTPHeaderField: "Content-Type"
        )
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        request.setValue("1", forHTTPHeaderField: "Connect-Protocol-Version")
        if let token, !token.isEmpty {
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }
        if let platform = options.clientPlatform {
            request.setValue(platform, forHTTPHeaderField: "X-Tokuly-Client")
        }
        for (name, value) in options.extraHeaders {
            request.setValue(value, forHTTPHeaderField: name)
        }
        return request
    }

    // MARK: - Unary

    func unary(
        service: String,
        method: String,
        request: ProtoJSONObject
    ) async throws -> TokulyResponse<ProtoJSONObject> {
        let token = try await options.credentials.resolve()
        let urlRequest = makeRequest(
            service: service,
            method: method,
            streaming: false,
            body: try request.jsonData(),
            token: token
        )
        let (data, response): (Data, URLResponse)
        do {
            (data, response) = try await dataTask(urlRequest)
        } catch let error as TokulyError {
            throw error
        } catch {
            throw TokulyError.transportError(error)
        }
        guard let http = response as? HTTPURLResponse else {
            throw TokulyError.transportError(URLError(.badServerResponse))
        }
        let headers = Self.lowercasedHeaders(http)
        guard (200..<300).contains(http.statusCode) else {
            throw TokulyError.fromResponse(status: http.statusCode, headers: headers, data: data)
        }
        let object: ProtoJSONObject
        do {
            object = try ProtoJSONObject.from(jsonData: data)
        } catch {
            throw TokulyError.decodingError(
                "could not decode unary response for \(service)/\(method)",
                headers: headers
            )
        }
        return TokulyResponse(value: object, headers: headers, statusCode: http.statusCode)
    }

    /// Completion-handler task wrapped in a continuation so the code works
    /// identically on Darwin and swift-corelibs-foundation (Linux).
    private func dataTask(_ request: URLRequest) async throws -> (Data, URLResponse) {
        try await withCheckedThrowingContinuation { continuation in
            session.dataTask(with: request) { data, response, error in
                if let error {
                    continuation.resume(throwing: error)
                } else if let data, let response {
                    continuation.resume(returning: (data, response))
                } else {
                    continuation.resume(throwing: URLError(.unknown))
                }
            }.resume()
        }
    }

    // MARK: - Server streaming

    func stream(
        service: String,
        method: String,
        request: ProtoJSONObject
    ) -> AsyncThrowingStream<ProtoJSONObject, Error> {
        AsyncThrowingStream { continuation in
            Task {
                let token: String?
                do {
                    token = try await self.options.credentials.resolve()
                } catch {
                    continuation.finish(throwing: error)
                    return
                }
                let urlRequest: URLRequest
                do {
                    urlRequest = self.makeRequest(
                        service: service,
                        method: method,
                        streaming: true,
                        body: try request.jsonData(),
                        token: token
                    )
                } catch {
                    continuation.finish(throwing: error)
                    return
                }
                let call = StreamingCall(
                    session: self.session,
                    request: urlRequest,
                    continuation: continuation
                )
                continuation.onTermination = { _ in call.cancel() }
                call.start()
            }
        }
    }

    // MARK: - Headers

    static func lowercasedHeaders(_ response: HTTPURLResponse) -> [String: String] {
        var result: [String: String] = [:]
        for (key, value) in response.allHeaderFields {
            result["\(key)".lowercased()] = "\(value)"
        }
        return result
    }
}

// MARK: - Incremental streaming call

/// A delegate-based streaming call. Bytes are framed into newline-delimited
/// JSON envelopes as they arrive and each data frame is yielded immediately;
/// the full stream is never buffered.
private final class StreamingCall: NSObject, URLSessionDataDelegate, @unchecked Sendable {
    private let session: URLSession
    private let request: URLRequest
    private let continuation: AsyncThrowingStream<ProtoJSONObject, Error>.Continuation
    private var task: URLSessionDataTask?
    private var callSession: URLSession?
    private var httpResponse: HTTPURLResponse?
    private var buffer = Data()
    private var errorBody = Data()
    private var collectingErrorBody = false
    private var finished = false
    private let lock = NSLock()

    init(
        session: URLSession,
        request: URLRequest,
        continuation: AsyncThrowingStream<ProtoJSONObject, Error>.Continuation
    ) {
        self.session = session
        self.request = request
        self.continuation = continuation
    }

    func start() {
        // A dedicated session owns the delegate for the lifetime of the call.
        let delegateSession = URLSession(
            configuration: session.configuration,
            delegate: self,
            delegateQueue: nil
        )
        lock.withLock { self.callSession = delegateSession }
        let task = delegateSession.dataTask(with: request)
        lock.withLock { self.task = task }
        if Task.isCancelled {
            finish(throwing: CancellationError())
            task.cancel()
            return
        }
        task.resume()
    }

    func cancel() {
        lock.withLock { self.task }?.cancel()
    }

    private func finish(throwing error: Error? = nil) {
        let shouldFinish = lock.withLock { () -> Bool in
            guard !finished else { return false }
            finished = true
            return true
        }
        guard shouldFinish else { return }
        if let error {
            continuation.finish(throwing: error)
        } else {
            continuation.finish()
        }
        lock.withLock { self.callSession }?.finishTasksAndInvalidate()
    }

    // MARK: URLSessionDataDelegate

    func urlSession(
        _ session: URLSession,
        dataTask: URLSessionDataTask,
        didReceive response: URLResponse,
        completionHandler: @escaping (URLSession.ResponseDisposition) -> Void
    ) {
        guard let http = response as? HTTPURLResponse else {
            completionHandler(.cancel)
            finish(throwing: TokulyError.transportError(URLError(.badServerResponse)))
            return
        }
        lock.withLock {
            self.httpResponse = http
            self.collectingErrorBody = !(200..<300).contains(http.statusCode)
        }
        completionHandler(.allow)
    }

    func urlSession(_ session: URLSession, dataTask: URLSessionDataTask, didReceive data: Data) {
        let errorMode = lock.withLock { self.collectingErrorBody }
        if errorMode {
            lock.withLock { self.errorBody.append(data) }
            return
        }
        lock.withLock { self.buffer.append(data) }
        drainLines()
    }

    func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
        if let error = error as NSError?, error.domain == NSURLErrorDomain, error.code == NSURLErrorCancelled,
           lock.withLock({ self.finished })
        {
            return
        }
        let (http, errorMode, body) = lock.withLock {
            (self.httpResponse, self.collectingErrorBody, self.errorBody)
        }
        if errorMode, let http {
            let headers = ConnectTransport.lowercasedHeaders(http)
            finish(throwing: TokulyError.fromResponse(
                status: http.statusCode, headers: headers, data: body
            ))
            return
        }
        if let error {
            finish(throwing: TokulyError.transportError(error))
            return
        }
        drainLines(final: true)
        finish()
    }

    /// Splits buffered bytes on newlines and routes each complete frame.
    private func drainLines() {
        drainLines(final: false)
    }

    private func drainLines(final: Bool) {
        while true {
            let line: Data? = lock.withLock { () -> Data? in
                guard let range = buffer.firstRange(of: Data([0x0A])) else { return nil }
                let line = buffer.subdata(in: buffer.startIndex..<range.lowerBound)
                buffer.removeSubrange(buffer.startIndex..<range.upperBound)
                return line
            }
            guard let line else { break }
            route(frame: line)
            if lock.withLock({ self.finished }) { return }
        }
        if final {
            let rest = lock.withLock { () -> Data in
                let rest = buffer
                buffer.removeAll()
                return rest
            }
            if !rest.isEmpty {
                route(frame: rest)
            }
        }
    }

    /// Routes one newline-delimited JSON envelope: data frames are yielded,
    /// `{"metadata": ...}` end frames are skipped, and
    /// `{"error": {...}}` end frames throw ``TokulyError``.
    private func route(frame: Data) {
        let trimmed = frame.trimmingWhitespace()
        guard !trimmed.isEmpty else { return }
        guard
            let json = try? JSONSerialization.jsonObject(with: trimmed) as? [String: Any]
        else {
            return
        }
        if let errorObject = json["error"] as? [String: Any] {
            let headers = lock.withLock { () -> [String: String] in
                guard let http = httpResponse else { return [:] }
                return ConnectTransport.lowercasedHeaders(http)
            }
            let code = errorObject["code"] as? String ?? TokulyError.Code.streamError
            let message = errorObject["message"] as? String ?? "stream failed"
            var details: [TokulyValue] = []
            if let rawDetails = errorObject["details"],
               let detailsData = try? JSONSerialization.data(withJSONObject: [rawDetails]),
               let decoded = try? TokulyValue.decode(from: detailsData),
               let array = decoded.arrayValue
            {
                details = array
            }
            lock.withLock { self.task }?.cancel()
            finish(throwing: TokulyError(
                httpStatus: lock.withLock { self.httpResponse?.statusCode ?? 200 },
                code: code,
                message: message,
                details: details,
                headers: headers
            ))
            return
        }
        if json.keys.allSatisfy({ $0 == "metadata" }) {
            return // end-stream marker: termination is signalled by task completion
        }
        if let data = try? JSONSerialization.data(withJSONObject: json),
           let value = try? TokulyValue.decode(from: data),
           let object = value.objectValue
        {
            continuation.yield(object)
        }
    }
}

private extension Data {
    func trimmingWhitespace() -> Data {
        var result = self
        while let first = result.first, first == 0x20 || first == 0x09 || first == 0x0D || first == 0x0A {
            result.removeFirst()
        }
        while let last = result.last, last == 0x20 || last == 0x09 || last == 0x0D || last == 0x0A {
            result.removeLast()
        }
        return result
    }

    func firstRange(of pattern: Data) -> Range<Index>? {
        guard !pattern.isEmpty, count >= pattern.count else { return nil }
        var index = startIndex
        while index < endIndex {
            if self[index] == pattern[pattern.startIndex] {
                let end = self.index(index, offsetBy: pattern.count, limitedBy: endIndex)
                if let end, self[index..<end] == pattern {
                    return index..<end
                }
            }
            index = self.index(after: index)
        }
        return nil
    }
}

private extension NSLock {
    func withLock<T>(_ body: () throws -> T) rethrows -> T {
        lock()
        defer { unlock() }
        return try body()
    }
}
