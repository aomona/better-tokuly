import ExpoModulesCore
import Foundation
import PushKit
import RNCallKeep

private let voipTokenKey = "tokuly.voip-token"

extension Notification.Name {
  static let tokulyVoipTokenChanged = Notification.Name("TokulyVoipTokenChanged")
  static let tokulyRingDeadlineExpired = Notification.Name("TokulyRingDeadlineExpired")
}

/** Registers PushKit before the app handles its first push. */
public final class TokulyCallScreenAppDelegateSubscriber: ExpoAppDelegateSubscriber, PKPushRegistryDelegate {
  private var registry: PKPushRegistry?

  @MainActor
  public func subscriberDidRegister() {
    RNCallKeep.setup([
      "appName": "Tokuly",
      "supportsVideo": true,
      "maximumCallGroups": 1,
      "maximumCallsPerCallGroup": 1,
    ])

    let registry = PKPushRegistry(queue: .main)
    registry.delegate = self
    registry.desiredPushTypes = [.voIP]
    self.registry = registry
  }

  public func pushRegistry(
    _ registry: PKPushRegistry,
    didUpdate pushCredentials: PKPushCredentials,
    for type: PKPushType
  ) {
    guard type == .voIP else { return }
    let token = pushCredentials.token.map { String(format: "%02x", $0) }.joined()
    UserDefaults.standard.set(token, forKey: voipTokenKey)
    NotificationCenter.default.post(name: .tokulyVoipTokenChanged, object: token)
  }

  public func pushRegistry(_ registry: PKPushRegistry, didInvalidatePushTokenFor type: PKPushType) {
    guard type == .voIP else { return }
    UserDefaults.standard.removeObject(forKey: voipTokenKey)
    NotificationCenter.default.post(name: .tokulyVoipTokenChanged, object: "")
  }

  public func pushRegistry(
    _ registry: PKPushRegistry,
    didReceiveIncomingPushWith payload: PKPushPayload,
    for type: PKPushType,
    completion: @escaping () -> Void
  ) {
    guard type == .voIP else {
      completion()
      return
    }

    let body = payload.dictionaryPayload
    let callData = body["data"] as? [String: Any]
    let rawCallId = callData?["call_id"] as? String
    let callId = rawCallId.flatMap { UUID(uuidString: $0)?.uuidString.lowercased() }
    let uuid = callId ?? UUID().uuidString
    let signal = body["call"] as? String
    let caller = body["title"] as? String ?? "Tokuly"
    let video = callData?["video"] as? Bool ?? false
    let sentAt = (body["sent_at"] as? NSNumber)?.doubleValue
      ?? (body["sent_at"] as? String).flatMap(Double.init)

    if let callId, signal == "ring" {
      let receivedAt = Date().timeIntervalSince1970 * 1000
      let deadline = sentAt.flatMap { $0.isFinite && $0 > 0 ? $0 * 1000 + 45_000 : nil }
        ?? receivedAt + 45_000
      TokulyCallScreenDeadline.endRingingAt(callId, atMillis: deadline)
    }

    // Every VoIP push is reported before JavaScript or the network is consulted.
    RNCallKeep.reportNewIncomingCall(
      uuid,
      handle: callId ?? uuid,
      handleType: "generic",
      hasVideo: video,
      localizedCallerName: caller,
      supportsHolding: false,
      supportsDTMF: false,
      supportsGrouping: false,
      supportsUngrouping: false,
      fromPushKit: true,
      payload: body
    ) {
      if callId == nil || signal != "ring" {
        RNCallKeep.endCall(withUUID: uuid, reason: 1)
      }
      completion()
    }
  }
}
