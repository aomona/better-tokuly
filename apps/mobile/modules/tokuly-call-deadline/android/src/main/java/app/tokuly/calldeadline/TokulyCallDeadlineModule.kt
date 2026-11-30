package app.tokuly.calldeadline

import android.os.Handler
import android.os.Looper
import android.telecom.Connection
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import io.wazo.callkeep.VoiceConnection
import io.wazo.callkeep.VoiceConnectionService

/**
 * Ends a call that still rings on the system's call screen when its ringing
 * time is up. JavaScript cannot be trusted with it: its timers stop while
 * the app is in the background, and the push that stops a ring may never
 * come (offline, a dropped push). The end is scheduled on the main looper
 * of the app's process, which Telecom keeps running while the call rings;
 * if the process dies, Telecom ends the call itself.
 */
class TokulyCallDeadlineModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("TokulyCallDeadline")

    /** Ends the ringing call `callId` at `atMillis` (epoch), unless it was answered or ended by then. */
    Function("endRingingAt") { callId: String, atMillis: Double ->
      val delay = (atMillis.toLong() - System.currentTimeMillis()).coerceAtLeast(0)
      handler.postDelayed({ endIfRinging(callId) }, delay)
    }
  }

  private companion object {
    val handler = Handler(Looper.getMainLooper())

    /** CallKeep's reason for a missed call: shown as missed, and no end event reaches JavaScript as a decline. */
    const val MISSED = 6

    fun endIfRinging(callId: String) {
      val connection = VoiceConnectionService.getConnection(callId) as? VoiceConnection ?: return
      if (connection.state != Connection.STATE_RINGING) return
      connection.reportDisconnect(MISSED)
    }
  }
}
