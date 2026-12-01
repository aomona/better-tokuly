import AVFoundation
import Foundation
import MapKit
import WebKit

#if os(macOS)
import AppKit
#else
import UIKit
#endif

/// Unified Apple Exact native module for Tokuly (`iOS` & `macOS`).
/// Exposes:
/// - Views: `tokuly-map` (`MKMapView` or deterministic agent tile), `tokuly-rtc-view` (LiveKit stage host)
/// - Calls/Async: `tokuly-status`, `tokuly-web-data`, `tokuly-trim`, `tokuly-call-deadline`
final class TokulyModule: ExactModule {
    private var deadlineTickets: [String: ExactTicket] = [:]

    override class var views: [String: ExactNativeFactory] {
        [
            "tokuly-map": ExactNativeFactory(for: TokulyModule.self) { owner, props, events in
                try TokulyMapViewInstance(module: owner, props: props, events: events)
            },
            "tokuly-rtc-view": ExactNativeFactory(for: TokulyModule.self) { owner, props, events in
                try TokulyRtcViewInstance(module: owner, props: props, events: events)
            },
        ]
    }

    override func call(_ request: [String: Any]) throws -> [String: Any] {
        let mod = (request["module"] as? String) ?? "tokuly-status"
        let method = (request["method"] as? String) ?? ""

        if mod == "tokuly-status" {
            return Self.statusPayload()
        }

        if mod == "tokuly-call-deadline" {
            return try handleCallDeadline(method: method, request: request)
        }

        throw ExactNativeRefusal("Unsupported synchronous call: \(mod)/\(method)")
    }

    override func later(_ request: [String: Any], reply: ExactReply) {
        let mod = (request["module"] as? String) ?? "tokuly-status"
        let method = (request["method"] as? String) ?? ""

        if mod == "tokuly-status" {
            reply.send(Self.statusPayload())
            return
        }

        if mod == "tokuly-call-deadline" {
            do {
                reply.send(try handleCallDeadline(method: method, request: request))
            } catch {
                reply.fail(error.localizedDescription)
            }
            return
        }

        if mod == "tokuly-web-data" && method == "clearAll" {
            if context.agent {
                reply.send([
                    "ok": true,
                    "cleared": true,
                    "platform": Self.platformName,
                    "agent": true,
                ])
                return
            }
            DispatchQueue.main.async {
                WKWebsiteDataStore.default().removeData(
                    ofTypes: WKWebsiteDataStore.allWebsiteDataTypes(),
                    modifiedSince: Date(timeIntervalSince1970: 0)
                ) {
                    reply.send([
                        "ok": true,
                        "cleared": true,
                        "platform": Self.platformName,
                    ])
                }
            }
            return
        }

        if mod == "tokuly-trim" && method == "trim" {
            handleTrim(request: request, reply: reply)
            return
        }

        reply.fail("Unsupported async native request: \(mod)/\(method)")
    }

    override func destroy() {
        for ticket in deadlineTickets.values {
            ticket.stop()
        }
        deadlineTickets.removeAll()
    }

    private func handleCallDeadline(method: String, request: [String: Any]) throws -> [String: Any] {
        guard let callId = (request["callId"] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines),
              !callId.isEmpty else {
            throw ExactNativeRefusal("callId is required")
        }

        deadlineTickets.removeValue(forKey: callId)?.stop()

        if method == "cancel" {
            return [
                "ok": true,
                "callId": callId,
                "cancelled": true,
                "platform": Self.platformName,
            ]
        }

        guard method == "endRingingAt" else {
            throw ExactNativeRefusal("Unsupported call-deadline method: \(method)")
        }

        let atMillis = (request["atMillis"] as? NSNumber)?.doubleValue ?? 0
        let delayMs = max(0, atMillis - context.now())
        let boundedDelay = context.agent ? min(delayMs, 50) : delayMs

        let ticket = context.after(boundedDelay) { [weak self] in
            self?.deadlineTickets.removeValue(forKey: callId)
            self?.context.changed("tokuly-call-deadline")
        }
        deadlineTickets[callId] = ticket

        return [
            "ok": true,
            "callId": callId,
            "scheduled": true,
            "delayMs": Int(delayMs.rounded()),
            "platform": Self.platformName,
        ]
    }

    private func handleTrim(request: [String: Any], reply: ExactReply) {
        guard let rawUri = (request["uri"] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines),
              !rawUri.isEmpty else {
            reply.send([
                "ok": false,
                "error": "対象の動画URIが空です。",
                "platform": Self.platformName,
            ])
            return
        }

        let startMs = (request["startMs"] as? NSNumber)?.doubleValue ?? -1
        let endMs = (request["endMs"] as? NSNumber)?.doubleValue ?? -1
        guard startMs.isFinite, endMs.isFinite, startMs >= 0, endMs > startMs else {
            reply.send([
                "ok": false,
                "error": "トリム範囲（startMs < endMs）が不正です。",
                "platform": Self.platformName,
            ])
            return
        }

        if context.agent {
            let output = context.temporary.appendingPathComponent("trim-agent-\(UUID().uuidString).mp4")
            reply.send([
                "ok": true,
                "outputUri": output.absoluteString,
                "startMs": Int(startMs.rounded()),
                "endMs": Int(endMs.rounded()),
                "durationMs": Int((endMs - startMs).rounded()),
                "mode": "apple-agent",
                "platform": Self.platformName,
            ])
            return
        }

        guard let sourceURL = URL(string: rawUri) else {
            reply.send([
                "ok": false,
                "error": "動画URLの形式が不正です。",
                "platform": Self.platformName,
            ])
            return
        }

        let asset = AVURLAsset(url: sourceURL)
        let outputURL = context.temporary.appendingPathComponent("trim-\(UUID().uuidString).mp4")
        guard let session = Self.makeExportSession(for: asset) else {
            reply.send([
                "ok": false,
                "error": "この動画はMP4として書き出せません。",
                "platform": Self.platformName,
            ])
            return
        }

        session.outputURL = outputURL
        session.outputFileType = .mp4
        session.shouldOptimizeForNetworkUse = true
        session.timeRange = CMTimeRange(
            start: CMTime(value: CMTimeValue(startMs), timescale: 1000),
            end: CMTime(value: CMTimeValue(endMs), timescale: 1000)
        )
        session.exportAsynchronously {
            if session.status == .completed {
                reply.send([
                    "ok": true,
                    "outputUri": outputURL.absoluteString,
                    "startMs": Int(startMs.rounded()),
                    "endMs": Int(endMs.rounded()),
                    "durationMs": Int((endMs - startMs).rounded()),
                    "mode": "avfoundation",
                    "platform": Self.platformName,
                ])
            } else {
                try? FileManager.default.removeItem(at: outputURL)
                reply.send([
                    "ok": false,
                    "error": session.error?.localizedDescription ?? "trim failed",
                    "platform": Self.platformName,
                ])
            }
        }
    }

    private static func makeExportSession(for asset: AVAsset) -> AVAssetExportSession? {
        if let passthrough = AVAssetExportSession(asset: asset, presetName: AVAssetExportPresetPassthrough),
           passthrough.supportedFileTypes.contains(.mp4) {
            return passthrough
        }
        return AVAssetExportSession(asset: asset, presetName: AVAssetExportPresetHighestQuality)
    }

    private static var platformName: String {
        #if os(macOS)
        return "macos"
        #else
        return "ios"
        #endif
    }

    private static func statusPayload() -> [String: Any] {
        [
            "ok": true,
            "customModulesLoaded": true,
            "platform": platformName,
            "modules": [
                "tokuly-map",
                "tokuly-rtc-view",
                "tokuly-trim",
                "tokuly-call-deadline",
                "tokuly-web-data",
            ],
        ]
    }
}

let exactModule: ExactModule.Type = TokulyModule.self

private final class TokulyMapViewInstance: ExactNativeInstance {
    private let container = ExactNativeView()
    private var mapView: MKMapView?
    private let module: TokulyModule

    init(module: TokulyModule, props: [String: String], events: ExactNativeEvents) throws {
        self.module = module
        super.init(events: events)
        if !module.context.agent {
            let map = MKMapView(frame: .zero)
            map.translatesAutoresizingMaskIntoConstraints = false
            container.addSubview(map)
            NSLayoutConstraint.activate([
                map.leadingAnchor.constraint(equalTo: container.leadingAnchor),
                map.trailingAnchor.constraint(equalTo: container.trailingAnchor),
                map.topAnchor.constraint(equalTo: container.topAnchor),
                map.bottomAnchor.constraint(equalTo: container.bottomAnchor),
            ])
            mapView = map
        }
        try setProps(props)
        events.intrinsicSize(CGSize(width: 320, height: 180))
        events.load()
    }

    override var view: ExactNativeView { container }

    override func setProps(_ props: [String: String]) throws {
        let lat = Double(props["lat"] ?? "") ?? 35.6812
        let lng = Double(props["lng"] ?? "") ?? 139.7671
        let span = props["mode"] == "heatmap" ? 0.08 : 0.03
        if let mapView, lat.isFinite, lng.isFinite {
            let region = MKCoordinateRegion(
                center: CLLocationCoordinate2D(latitude: lat, longitude: lng),
                span: MKCoordinateSpan(latitudeDelta: span, longitudeDelta: span)
            )
            mapView.setRegion(region, animated: false)
        }
    }

    override func destroy() {
        mapView?.removeFromSuperview()
        mapView = nil
    }
}

private final class TokulyRtcViewInstance: ExactNativeInstance {
    private let stageView = ExactNativeView()

    init(module: TokulyModule, props: [String: String], events: ExactNativeEvents) throws {
        super.init(events: events)
        try setProps(props)
        events.intrinsicSize(CGSize(width: 320, height: 160))
        events.load()
    }

    override var view: ExactNativeView { stageView }

    override func setProps(_ props: [String: String]) throws {
        #if os(macOS)
        stageView.wantsLayer = true
        stageView.layer?.backgroundColor = NSColor.controlAccentColor.withAlphaComponent(0.12).cgColor
        stageView.layer?.cornerRadius = 12
        #else
        stageView.backgroundColor = UIColor.systemIndigo.withAlphaComponent(0.12)
        stageView.layer.cornerRadius = 12
        #endif
    }
}
