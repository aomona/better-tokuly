package exact.app

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.util.SizeF
import android.view.View
import dev.exact.canvas.NativeModule
import dev.exact.canvas.NativeModules
import dev.exact.canvas.NativeViewSizing
import org.json.JSONObject

/**
 * Custom Android Native View roster for Tokuly (`tokuly-map` and `tokuly-rtc-view`).
 */
class Modules : NativeModules {
    override val modules: Map<String, NativeModule> = mapOf(
        "tokuly-map" to TokulyMapViewModule(),
        "tokuly-rtc-view" to TokulyRtcViewModule(),
    )
}

private class TokulyMapViewModule : NativeModule {
    override fun create(context: Context, props: JSONObject): View =
        TokulyMapCanvasView(context).apply { applyProps(props) }

    override fun update(view: View, props: JSONObject) {
        (view as? TokulyMapCanvasView)?.applyProps(props)
    }

    override fun events(view: View, emit: (String, String) -> Unit) {
        emit("load", "")
    }

    override fun sizing(view: View, events: NativeViewSizing) {
        events.intrinsicSize(SizeF(320f, 180f))
    }
}

private class TokulyRtcViewModule : NativeModule {
    override fun create(context: Context, props: JSONObject): View =
        TokulyRtcCanvasView(context).apply { applyProps(props) }

    override fun update(view: View, props: JSONObject) {
        (view as? TokulyRtcCanvasView)?.applyProps(props)
    }

    override fun events(view: View, emit: (String, String) -> Unit) {
        emit("load", "")
    }

    override fun sizing(view: View, events: NativeViewSizing) {
        events.intrinsicSize(SizeF(320f, 160f))
    }
}

private class TokulyMapCanvasView(context: Context) : View(context) {
    private var label = "ライブマップ · 東京エリア"
    private val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#EBE6FA") }
    private val roadPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.WHITE
        strokeWidth = 14f
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
    }
    private val majorRoadPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#DCD3F7")
        strokeWidth = 22f
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
    }
    private val parkPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#DAF5B3") }
    private val waterPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#BCE3FF") }
    private val haloPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#387859F7") }
    private val inkPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#17122B") }
    private val whitePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE }
    private val brandPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#7859F7") }
    private val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#17122B")
        textSize = 28f
    }

    fun applyProps(props: JSONObject) {
        val mode = props.optString("mode", "map")
        val locality = props.optString("locality", "東京エリア").ifBlank { "東京エリア" }
        val pins = props.optString("pins", "0")
        label = "$mode · $locality ($pins pins)"
        invalidate()
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val w = width.toFloat()
        val h = height.toFloat()
        canvas.drawRect(0f, 0f, w, h, bgPaint)
        canvas.drawRoundRect(RectF(w * 0.08f, h * 0.24f, w * 0.94f, h * 0.34f), 28f, 28f, waterPaint)
        canvas.drawRoundRect(RectF(w * 0.10f, h * 0.42f, w * 0.38f, h * 0.56f), 24f, 24f, parkPaint)
        canvas.drawRoundRect(RectF(w * 0.64f, h * 0.52f, w * 0.88f, h * 0.66f), 24f, 24f, parkPaint)
        canvas.drawLine(0f, h * 0.18f, w, h * 0.15f, roadPaint)
        canvas.drawLine(0f, h * 0.46f, w, h * 0.44f, roadPaint)
        canvas.drawLine(0f, h * 0.72f, w, h * 0.70f, roadPaint)
        canvas.drawLine(w * 0.22f, 0f, w * 0.20f, h, roadPaint)
        canvas.drawLine(w * 0.76f, 0f, w * 0.74f, h, roadPaint)
        canvas.drawLine(0f, h * 0.58f, w, h * 0.55f, majorRoadPaint)
        canvas.drawLine(w * 0.46f, 0f, w * 0.48f, h, majorRoadPaint)

        val cx = w / 2f
        val cy = h * 0.46f
        canvas.drawCircle(cx, cy, 42f, haloPaint)
        canvas.drawCircle(cx, cy, 22f, inkPaint)
        canvas.drawCircle(cx, cy, 17f, whitePaint)
        canvas.drawCircle(cx, cy, 11f, brandPaint)

        textPaint.textAlign = Paint.Align.CENTER
        textPaint.alpha = 150
        canvas.drawText(label, cx, cy + 72f, textPaint)
    }
}

private class TokulyRtcCanvasView(context: Context) : View(context) {
    private var label = "RTC Stage"
    private val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#1E1B4B") }
    private val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.WHITE
        textSize = 32f
    }

    fun applyProps(props: JSONObject) {
        val kind = props.optString("kind", "live")
        val status = props.optString("roomStatus", props.optString("status", "ready"))
        val participants = props.optString("participants", "1")
        label = "$kind · $status · ${participants}人"
        invalidate()
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val rect = RectF(0f, 0f, width.toFloat(), height.toFloat())
        canvas.drawRoundRect(rect, 24f, 24f, bgPaint)
        canvas.drawText(label, 32f, height / 2f + 10f, textPaint)
    }
}
