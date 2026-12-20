package expo.modules.timeralarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.SystemClock
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

class TaskWidget : AppWidgetProvider() {
  override fun onUpdate(c: Context, m: AppWidgetManager, ids: IntArray) { refresh(c) }

  override fun onAppWidgetOptionsChanged(c: Context?, m: AppWidgetManager?, id: Int, o: Bundle?) {
    super.onAppWidgetOptionsChanged(c, m, id, o)
    if (c != null) refresh(c)
  }

  override fun onReceive(c: Context, i: Intent) {
    super.onReceive(c, i)
    if (i.action == TICK || i.action == Intent.ACTION_BOOT_COMPLETED || i.action == Intent.ACTION_MY_PACKAGE_REPLACED) refresh(c)
  }

  companion object {
    const val TICK = "expo.modules.timeralarm.WIDGET_TICK"
    private const val PREF = "tt_widget"

    fun save(c: Context, json: String) {
      c.getSharedPreferences(PREF, 0).edit().putString("data", json).apply()
      refresh(c)
    }

    private fun whenText(at: Long, h24: Boolean): String {
      val t = SimpleDateFormat(if (h24) "HH:mm" else "h:mm a", Locale.getDefault()).format(Date(at))
      val a = Calendar.getInstance().apply { timeInMillis = at }
      val cal = Calendar.getInstance()
      val sameDay = cal.get(Calendar.YEAR) == a.get(Calendar.YEAR) && cal.get(Calendar.DAY_OF_YEAR) == a.get(Calendar.DAY_OF_YEAR)
      cal.add(Calendar.DAY_OF_YEAR, 1)
      val tomorrow = cal.get(Calendar.YEAR) == a.get(Calendar.YEAR) && cal.get(Calendar.DAY_OF_YEAR) == a.get(Calendar.DAY_OF_YEAR)
      val day = if (sameDay) "Today" else if (tomorrow) "Tomorrow" else SimpleDateFormat("EEE d MMM", Locale.getDefault()).format(Date(at))
      return "$day, $t"
    }

    private fun schedule(c: Context, at: Long) {
      val am = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager
      val pi = PendingIntent.getBroadcast(
        c, 7001, Intent(c, TaskWidget::class.java).setAction(TICK),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
      )
      am.cancel(pi)
      if (at > 0L) {
        try { am.setExactAndAllowWhileIdle(AlarmManager.RTC, at + 1000, pi) }
        catch (_: Exception) { am.setAndAllowWhileIdle(AlarmManager.RTC, at + 1000, pi) }
      }
    }

    private fun bg(theme: String): Int = when (theme) {
      "blue" -> R.drawable.tt_widget_bg_blue
      "purple" -> R.drawable.tt_widget_bg_purple
      "red" -> R.drawable.tt_widget_bg_red
      "dark" -> R.drawable.tt_widget_bg_dark
      else -> R.drawable.tt_widget_bg
    }

    private fun fxColor(theme: String): Int = when (theme) {
      "blue" -> 0xFF9CC4FF.toInt()
      "purple" -> 0xFFD3B8FF.toInt()
      "red" -> 0xFFFFA3B6.toInt()
      "dark" -> 0xFFC9DCD3.toInt()
      else -> 0xFF7DFFC4.toInt()
    }

    private val FX = mapOf(
      "eclipse" to Pair(R.id.tt_fx_eclipse, 8),
      "orbit" to Pair(R.id.tt_fx_orbit, 8),
      "neon" to Pair(R.id.tt_fx_neon, 6)
    )

    private fun applyFx(c: Context, rv: RemoteViews, fx: String, theme: String) {
      val color = fxColor(theme)
      for ((name, p) in FX) {
        val on = name == fx
        rv.setViewVisibility(p.first, if (on) View.VISIBLE else View.GONE)
        if (on) {
          for (i in 0 until p.second) {
            val id = c.resources.getIdentifier("tt_fx_${name}_$i", "id", c.packageName)
            if (id != 0) rv.setInt(id, "setColorFilter", color)
          }
        }
      }
    }

    fun refresh(c: Context) {
      val mgr = AppWidgetManager.getInstance(c)
      val ids = mgr.getAppWidgetIds(ComponentName(c, TaskWidget::class.java))
      val data = try { JSONObject(c.getSharedPreferences(PREF, 0).getString("data", "{}") ?: "{}") } catch (_: Exception) { JSONObject() }
      val enabled = data.optBoolean("enabled", true)
      val h24 = data.optBoolean("h24", false)
      val theme = data.optString("theme", "green")
      val content = data.optString("content", "task")
      val fx = data.optString("fx", "none")
      val items = data.optJSONArray("items")
      val now = System.currentTimeMillis()
      var title: String? = null
      var kind = "task"
      var at = 0L
      if (items != null) {
        for (k in 0 until items.length()) {
          val o = items.getJSONObject(k)
          val kd = o.optString("kind", "task")
          if (content != "both" && kd != content) continue
          if (o.getLong("at") > now) { title = o.getString("title"); at = o.getLong("at"); kind = kd; break }
        }
      }
      val d = c.resources.displayMetrics.density
      val open = c.packageManager.getLaunchIntentForPackage(c.packageName)
      for (id in ids) {
        val opt = mgr.getAppWidgetOptions(id)
        val wDp = opt.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0).let { if (it > 0) it else 150 }
        val hDp = opt.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0).let { if (it > 0) it else 70 }
        val sc = minOf(wDp / 150f, hDp / 70f).coerceIn(0.7f, 2.2f)
        val pad = ((if (hDp < 60) 8 else 12) * d).toInt()
        val rv = RemoteViews(c.packageName, R.layout.tt_widget)
        rv.setInt(R.id.tt_root, "setBackgroundResource", bg(theme))
        applyFx(c, rv, fx, theme)
        rv.setViewPadding(R.id.tt_root, pad, pad, pad, pad)
        rv.setTextViewTextSize(R.id.tt_label, TypedValue.COMPLEX_UNIT_SP, 10f * sc)
        rv.setTextViewTextSize(R.id.tt_title, TypedValue.COMPLEX_UNIT_SP, 16f * sc)
        rv.setTextViewTextSize(R.id.tt_count, TypedValue.COMPLEX_UNIT_SP, 20f * sc)
        rv.setTextViewTextSize(R.id.tt_when, TypedValue.COMPLEX_UNIT_SP, 11f * sc)
        rv.setViewVisibility(R.id.tt_label, if (hDp >= 85) View.VISIBLE else View.GONE)
        rv.setViewVisibility(R.id.tt_when, if (hDp >= 105) View.VISIBLE else View.GONE)
        rv.setTextViewText(R.id.tt_label, if (kind == "activity") "NEXT ACTIVITY" else "NEXT TASK")
        if (open != null) {
          val tap = PendingIntent.getActivity(c, 0, open, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
          rv.setOnClickPendingIntent(R.id.tt_root, tap)
          rv.setOnClickPendingIntent(R.id.tt_wrap, tap)
        }
        if (!enabled) {
          rv.setTextViewText(R.id.tt_title, "Hidden")
          rv.setTextViewText(R.id.tt_when, "Turn it on in TimerScheduler settings")
          rv.setViewVisibility(R.id.tt_count, View.GONE)
        } else if (title == null) {
          rv.setTextViewText(R.id.tt_title, if (content == "activity") "No upcoming activities" else if (content == "both") "Nothing coming up" else "No upcoming tasks")
          rv.setTextViewText(R.id.tt_when, "Add one in TimerScheduler")
          rv.setViewVisibility(R.id.tt_count, View.GONE)
        } else {
          rv.setTextViewText(R.id.tt_title, title)
          rv.setTextViewText(R.id.tt_when, whenText(at, h24))
          rv.setViewVisibility(R.id.tt_count, if (hDp >= 45) View.VISIBLE else View.GONE)
          rv.setChronometerCountDown(R.id.tt_count, true)
          rv.setChronometer(R.id.tt_count, SystemClock.elapsedRealtime() + (at - now), "in %s", true)
        }
        mgr.updateAppWidget(id, rv)
      }
      schedule(c, if (enabled && title != null) at else 0L)
    }
  }
}
