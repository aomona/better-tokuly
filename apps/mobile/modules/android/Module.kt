package exact.app

import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMuxer
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.webkit.CookieManager
import android.webkit.WebStorage
import android.webkit.WebView
import dev.exact.canvas.ExactModule
import dev.exact.canvas.ExactReply
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.nio.ByteBuffer
import java.util.UUID
import java.util.concurrent.Executors

/**
 * Tokuly Android Exact native module (`tokuly-status`, `tokuly-web-data`,
 * `tokuly-trim`, and `tokuly-call-deadline`).
 */
class Module : ExactModule() {
    private val mainHandler = Handler(Looper.getMainLooper())
    private val worker = Executors.newSingleThreadExecutor()
    private val deadlineTokens = HashMap<String, Long>()
    private var nextDeadlineToken = 0L

    override fun call(request: JSONObject): JSONObject {
        val mod = request.optString("module", "tokuly-status")
        val method = request.optString("method", "")
        return when {
            mod == "tokuly-status" -> statusPayload()
            mod == "tokuly-call-deadline" -> handleCallDeadline(method, request)
            else -> throw IllegalArgumentException("Unsupported synchronous call: $mod/$method")
        }
    }

    override fun later(request: JSONObject, reply: ExactReply) {
        val mod = request.optString("module", "tokuly-status")
        val method = request.optString("method", "")

        when {
            mod == "tokuly-status" -> reply.send(statusPayload())
            mod == "tokuly-call-deadline" -> reply.send(handleCallDeadline(method, request))
            mod == "tokuly-web-data" && method == "clearAll" -> handleClearWebData(reply)
            mod == "tokuly-trim" && method == "trim" -> handleTrim(request, reply)
            else -> reply.fail("Unsupported async native request: $mod/$method")
        }
    }

    override fun destroy() {
        synchronized(deadlineTokens) {
            deadlineTokens.clear()
        }
        worker.shutdownNow()
    }

    private fun handleCallDeadline(method: String, request: JSONObject): JSONObject {
        val callId = request.optString("callId", "").trim()
        require(callId.isNotEmpty()) { "callId is required" }

        if (method == "cancel") {
            synchronized(deadlineTokens) {
                deadlineTokens.remove(callId)
            }
            return JSONObject()
                .put("ok", true)
                .put("callId", callId)
                .put("cancelled", true)
                .put("platform", "android")
        }

        require(method == "endRingingAt") { "Unsupported call-deadline method: $method" }

        val atMillis = request.optDouble("atMillis", 0.0)
        val delayMs = (atMillis - context.now()).takeIf { it.isFinite() }?.coerceAtLeast(0.0) ?: 0.0
        val boundedDelay = if (context.agent) delayMs.coerceAtMost(50.0) else delayMs

        val token = synchronized(deadlineTokens) {
            nextDeadlineToken += 1
            nextDeadlineToken.also { deadlineTokens[callId] = it }
        }

        context.after(boundedDelay) {
            val active = synchronized(deadlineTokens) {
                if (deadlineTokens[callId] == token) {
                    deadlineTokens.remove(callId)
                    true
                } else {
                    false
                }
            }
            if (active) {
                context.changed("tokuly-call-deadline")
            }
        }

        return JSONObject()
            .put("ok", true)
            .put("callId", callId)
            .put("scheduled", true)
            .put("delayMs", delayMs.toLong())
            .put("platform", "android")
    }

    private fun handleClearWebData(reply: ExactReply) {
        if (context.agent) {
            reply.send(
                JSONObject()
                    .put("ok", true)
                    .put("cleared", true)
                    .put("platform", "android")
                    .put("agent", true)
            )
            return
        }

        mainHandler.post {
            try {
                WebStorage.getInstance().deleteAllData()
                val view = WebView(context.application)
                view.clearCache(true)
                view.destroy()
                val cookies = CookieManager.getInstance()
                cookies.removeAllCookies {
                    cookies.flush()
                    reply.send(
                        JSONObject()
                            .put("ok", true)
                            .put("cleared", true)
                            .put("platform", "android")
                    )
                }
            } catch (t: Throwable) {
                reply.fail(t.message ?: "clearAll failed")
            }
        }
    }

    private fun handleTrim(request: JSONObject, reply: ExactReply) {
        val rawUri = request.optString("uri", "").trim()
        if (rawUri.isEmpty()) {
            reply.send(
                JSONObject()
                    .put("ok", false)
                    .put("error", "対象の動画URIが空です。")
                    .put("platform", "android")
            )
            return
        }

        val startMs = request.optDouble("startMs", -1.0)
        val endMs = request.optDouble("endMs", -1.0)
        if (!startMs.isFinite() || !endMs.isFinite() || startMs < 0.0 || endMs <= startMs) {
            reply.send(
                JSONObject()
                    .put("ok", false)
                    .put("error", "トリム範囲（startMs < endMs）が不正です。")
                    .put("platform", "android")
            )
            return
        }

        val output = File(context.application.cacheDir, "trim-${UUID.randomUUID()}.mp4")
        if (context.agent) {
            reply.send(
                JSONObject()
                    .put("ok", true)
                    .put("outputUri", Uri.fromFile(output).toString())
                    .put("startMs", startMs.toLong())
                    .put("endMs", endMs.toLong())
                    .put("durationMs", (endMs - startMs).toLong())
                    .put("mode", "android-agent")
                    .put("platform", "android")
            )
            return
        }

        worker.execute {
            val extractor = MediaExtractor()
            var muxer: MediaMuxer? = null
            try {
                extractor.setDataSource(context.application, Uri.parse(rawUri), null)
                val trackCount = extractor.trackCount
                muxer = MediaMuxer(output.absolutePath, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
                val trackIndexMap = HashMap<Int, Int>()
                var bufferSize = 256 * 1024

                for (i in 0 until trackCount) {
                    val format = extractor.getTrackFormat(i)
                    val mime = format.getString(MediaFormat.KEY_MIME) ?: continue
                    if (mime.startsWith("video/") || mime.startsWith("audio/")) {
                        extractor.selectTrack(i)
                        val dstIndex = muxer.addTrack(format)
                        trackIndexMap[i] = dstIndex
                        if (format.containsKey(MediaFormat.KEY_MAX_INPUT_SIZE)) {
                            val reqSize = format.getInteger(MediaFormat.KEY_MAX_INPUT_SIZE)
                            if (reqSize > bufferSize) bufferSize = reqSize
                        }
                    }
                }

                muxer.start()
                val startUs = (startMs * 1000.0).toLong()
                val endUs = (endMs * 1000.0).toLong()
                extractor.seekTo(startUs, MediaExtractor.SEEK_TO_CLOSEST_SYNC)

                val buffer = ByteBuffer.allocate(bufferSize)
                val info = MediaCodec.BufferInfo()
                while (true) {
                    val sampleTrack = extractor.sampleTrackIndex
                    if (sampleTrack < 0) break
                    val sampleTimeUs = extractor.sampleTime
                    if (sampleTimeUs > endUs) break
                    val sampleSize = extractor.readSampleData(buffer, 0)
                    if (sampleSize < 0) break
                    val dstTrack = trackIndexMap[sampleTrack]
                    if (dstTrack != null && sampleTimeUs >= startUs) {
                        info.offset = 0
                        info.size = sampleSize
                        info.presentationTimeUs = sampleTimeUs - startUs
                        info.flags = extractor.sampleFlags
                        muxer.writeSampleData(dstTrack, buffer, info)
                    }
                    extractor.advance()
                }

                muxer.stop()
                reply.send(
                    JSONObject()
                        .put("ok", true)
                        .put("outputUri", Uri.fromFile(output).toString())
                        .put("startMs", startMs.toLong())
                        .put("endMs", endMs.toLong())
                        .put("durationMs", (endMs - startMs).toLong())
                        .put("mode", "media-muxer")
                        .put("platform", "android")
                )
            } catch (t: Throwable) {
                output.delete()
                reply.send(
                    JSONObject()
                        .put("ok", false)
                        .put("error", t.message ?: "trim failed")
                        .put("platform", "android")
                )
            } finally {
                try { extractor.release() } catch (_: Throwable) {}
                try { muxer?.release() } catch (_: Throwable) {}
            }
        }
    }

    private fun statusPayload(): JSONObject =
        JSONObject()
            .put("ok", true)
            .put("customModulesLoaded", true)
            .put("platform", "android")
            .put(
                "modules",
                JSONArray(
                    listOf(
                        "tokuly-map",
                        "tokuly-rtc-view",
                        "tokuly-trim",
                        "tokuly-call-deadline",
                        "tokuly-web-data",
                    )
                )
            )
}
