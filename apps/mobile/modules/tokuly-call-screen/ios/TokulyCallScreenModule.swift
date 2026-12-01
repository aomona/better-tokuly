import ExpoModulesCore
import Foundation
import RNCallKeep

private let voipTokenKey = "tokuly.voip-token"

public final class TokulyCallScreenModule: Module {
  private var observers: [NSObjectProtocol] = []

  public func definition() -> ModuleDefinition {
    Name("TokulyCallScreen")
    Events("onVoipTokenChange", "onRingDeadline")

    OnCreate {
      observers.append(NotificationCenter.default.addObserver(
        forName: .tokulyVoipTokenChanged,
        object: nil,
        queue: .main
      ) { [weak self] notification in
        guard let token = notification.object as? String else { return }
        self?.sendEvent("onVoipTokenChange", ["token": token])
      })
      observers.append(NotificationCenter.default.addObserver(
        forName: .tokulyRingDeadlineExpired,
        object: nil,
        queue: .main
      ) { [weak self] notification in
        guard let callId = notification.object as? String else { return }
        self?.sendEvent("onRingDeadline", ["callId": callId])
      })
    }

    OnDestroy {
      observers.forEach(NotificationCenter.default.removeObserver)
      observers = []
    }

    AsyncFunction("voipToken") { () -> String? in
      UserDefaults.standard.string(forKey: voipTokenKey)
    }

    Function("endRingingAt") { (callId: String, atMillis: Double) in
      TokulyCallScreenDeadline.endRingingAt(callId, atMillis: atMillis)
    }

    Function("cancelRinging") { (callId: String) in
      TokulyCallScreenDeadline.cancel(callId)
    }
  }
}

/** CallKit owns the call UI when JavaScript is suspended. */
enum TokulyCallScreenDeadline {
  private static var workItems: [String: DispatchWorkItem] = [:]

  static func endRingingAt(_ callId: String, atMillis: Double) {
    DispatchQueue.main.async {
      workItems.removeValue(forKey: callId)?.cancel()
      let delay = max(0, atMillis / 1000 - Date().timeIntervalSince1970)
      let workItem = DispatchWorkItem {
        workItems.removeValue(forKey: callId)
        // CallKeep's CallKit reason 3 is unanswered, not a user decline.
        RNCallKeep.endCall(withUUID: callId, reason: 3)
        NotificationCenter.default.post(name: .tokulyRingDeadlineExpired, object: callId)
      }
      workItems[callId] = workItem
      DispatchQueue.main.asyncAfter(deadline: .now() + delay, execute: workItem)
    }
  }

  static func cancel(_ callId: String) {
    DispatchQueue.main.async {
      workItems.removeValue(forKey: callId)?.cancel()
    }
  }
}
