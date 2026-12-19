package expo.modules.timeralarm

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import org.json.JSONArray

// A ScrollView that never grows taller than maxH, so long step lists scroll inside the card.
class MaxHeightScrollView(c: Context, private val maxH: Int) : ScrollView(c) {
  override fun onMeasure(w: Int, h: Int) {
    super.onMeasure(w, View.MeasureSpec.makeMeasureSpec(maxH, View.MeasureSpec.AT_MOST))
  }
}

class AlarmActivity : Activity() {
  override fun onCreate(b: Bundle?) {
    super.onCreate(b)
    if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true) }
    else window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    build(intent)
  }

  private fun col(s: String?): Int =
    try { Color.parseColor(if (s.isNullOrEmpty()) "#00C16E" else s) } catch (_: Exception) { Color.parseColor("#00C16E") }

  private fun build(i: Intent) {
    val d = resources.displayMetrics.density
    fun px(v: Int) = (v * d).toInt()
    val green = Color.parseColor("#00C16E")
    val colorStr = i.getStringExtra("color") ?: ""
    val color = col(colorStr)
    val title = i.getStringExtra("title") ?: "TimerScheduler"
    val body = i.getStringExtra("body") ?: ""
    val snooze = i.getIntExtra("snooze", 5)
    val type = i.getStringExtra("type") ?: ""
    val mode = i.getStringExtra("mode") ?: "both"
    val kind = i.getStringExtra("kind") ?: ""
    val time = i.getStringExtra("time") ?: ""
    val stepsStr = i.getStringExtra("steps") ?: "[]"
    val steps = ArrayList<String>()
    try {
      val a = JSONArray(stepsStr)
      for (k in 0 until a.length()) steps.add(a.getString(k))
    } catch (_: Exception) {}

    fun shape(bg: Int, r: Float) = GradientDrawable().apply { setColor(bg); cornerRadius = r * d }
    fun label(t: String, sp: Float, c: Int, bold: Boolean) = TextView(this).apply {
      text = t; textSize = sp; setTextColor(c); gravity = Gravity.CENTER
      if (bold) setTypeface(null, Typeface.BOLD)
    }

    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER_HORIZONTAL
      setBackgroundColor(green)
      setPadding(px(24), px(44), px(24), px(28))
    }

    // top: app name and kind chip
    val top = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER }
    top.addView(label("TIMERSCHEDULER", 13f, Color.WHITE, true).apply { letterSpacing = 0.2f })
    if (kind.isNotEmpty()) {
      top.addView(label(kind.uppercase(), 11f, Color.WHITE, true).apply {
        letterSpacing = 0.1f
        background = shape(Color.argb(70, 255, 255, 255), 12f)
        setPadding(px(10), px(4), px(10), px(4))
      }, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { leftMargin = px(10) })
    }
    root.addView(top)

    // card: title, time, details, steps
    val card = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      background = shape(Color.WHITE, 24f)
      setPadding(px(20), px(20), px(20), px(16))
    }
    card.addView(label(title, 28f, color, true))
    if (time.isNotEmpty()) card.addView(label(time, 18f, Color.parseColor("#222222"), true).apply { setPadding(0, px(6), 0, 0) })
    if (body.isNotEmpty()) card.addView(label(body, 14f, Color.parseColor("#666666"), false).apply { setPadding(0, px(4), 0, 0) })

    if (steps.isNotEmpty()) {
      card.addView(View(this).apply { setBackgroundColor(Color.parseColor("#EEEEEE")) },
        LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, px(1)).apply { topMargin = px(14); bottomMargin = px(12) })
      card.addView(TextView(this).apply {
        text = "STEPS (" + steps.size + ")"; textSize = 12f; setTypeface(null, Typeface.BOLD)
        setTextColor(Color.parseColor("#7A8580")); letterSpacing = 0.1f
      })
      val list = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
      steps.forEachIndexed { n, s ->
        val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL; setPadding(0, px(6), 0, px(6)) }
        row.addView(TextView(this).apply {
          text = (n + 1).toString(); textSize = 14f; setTypeface(null, Typeface.BOLD)
          setTextColor(Color.WHITE); gravity = Gravity.CENTER
          background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(color) }
        }, LinearLayout.LayoutParams(px(28), px(28)))
        row.addView(TextView(this).apply {
          text = s; textSize = 17f; setTextColor(Color.parseColor("#222222"))
        }, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply { leftMargin = px(12) })
        list.addView(row)
      }
      val maxH = (resources.displayMetrics.heightPixels * 0.34f).toInt()
      card.addView(MaxHeightScrollView(this, maxH).apply { addView(list) },
        LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = px(6) })
    }
    root.addView(card, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = px(18) })

    // pushes the buttons to the bottom
    root.addView(View(this), LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))

    val dismiss = Button(this).apply {
      text = "DISMISS"; textSize = 22f; setTypeface(null, Typeface.BOLD)
      setTextColor(green); background = shape(Color.WHITE, 36f)
      setOnClickListener {
        stopService(Intent(this@AlarmActivity, AlarmService::class.java))
        finishAndRemoveTask()
      }
    }
    root.addView(dismiss, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, px(68)).apply { topMargin = px(20) })

    val snz = Button(this).apply {
      text = "SNOOZE $snooze MIN"; textSize = 17f; setTypeface(null, Typeface.BOLD)
      setTextColor(Color.WHITE); background = shape(Color.argb(90, 0, 0, 0), 36f)
      setOnClickListener {
        Alarms.snooze(this@AlarmActivity, title, body, colorStr, snooze, type, mode, kind, time, stepsStr)
        Toast.makeText(this@AlarmActivity, "Snoozed for $snooze min", Toast.LENGTH_SHORT).show()
        stopService(Intent(this@AlarmActivity, AlarmService::class.java))
        finishAndRemoveTask()
      }
    }
    root.addView(snz, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, px(56)).apply { topMargin = px(12) })

    val scroll = ScrollView(this).apply { isFillViewport = true; setBackgroundColor(green); addView(root) }
    setContentView(scroll)
  }

  override fun onNewIntent(i: Intent) { super.onNewIntent(i); setIntent(i); build(i) }

  @Suppress("OVERRIDE_DEPRECATION")
  override fun onBackPressed() {}
}
