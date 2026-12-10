package expo.modules.timeralarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import org.json.JSONArray

object Alarms {
  const val FIRE = "expo.modules.timeralarm.FIRE"

  fun fire(
    c: Context, id: Int, title: String, body: String, color: String = "", snooze: Int = 5,
    type: String = "", mode: String = "both", kind: String = "", time: String = "", steps: String = "[]"
  ): PendingIntent {
    val i = Intent(c, AlarmReceiver::class.java).setAction(FIRE)
      .putExtra("title", title).putExtra("body", body).putExtra("color", color)
      .putExtra("snooze", snooze).putExtra("type", type).putExtra("mode", mode)
      .putExtra("kind", kind).putExtra("time", time).putExtra("steps", steps)
    return PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
  }

  private fun shown(c: Context): PendingIntent =
    PendingIntent.getActivity(c, 0, c.packageManager.getLaunchIntentForPackage(c.packageName), PendingIntent.FLAG_IMMUTABLE)

  fun set(c: Context, json: String) {
    val am = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val sp = c.getSharedPreferences("tt_alarms", 0)
    val old = JSONArray(sp.getString("items", "[]"))
    for (k in 0 until old.length()) am.cancel(fire(c, old.getJSONObject(k).getInt("id"), "", ""))
    val now = System.currentTimeMillis()
    val arr = JSONArray(json)
    for (k in 0 until arr.length()) {
      val o = arr.getJSONObject(k)
      val at = o.getLong("at")
      if (at > now) am.setAlarmClock(
        AlarmManager.AlarmClockInfo(at, shown(c)),
        fire(
          c, o.getInt("id"), o.getString("title"), o.optString("body", ""), o.optString("color", ""),
          o.optInt("snooze", 5), o.optString("type", ""), o.optString("mode", "both"),
          o.optString("kind", ""), o.optString("time", ""), o.optString("steps", "[]")
        )
      )
    }
    sp.edit().putString("items", json).apply()
  }

  fun snooze(
    c: Context, title: String, body: String, color: String, minutes: Int, type: String, mode: String,
    kind: String, time: String, steps: String
  ) {
    val am = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val at = System.currentTimeMillis() + minutes * 60000L
    val id = 500000 + ((at / 1000) % 400000).toInt()
    am.setAlarmClock(AlarmManager.AlarmClockInfo(at, shown(c)), fire(c, id, title, body, color, minutes, type, mode, kind, time, steps))
  }

  fun test(c: Context, mode: String) {
    val am = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    am.setAlarmClock(
      AlarmManager.AlarmClockInfo(System.currentTimeMillis() + 10000, shown(c)),
      fire(
        c, 999999, "Test alarm", "Exercise \u00B7 Gym", "#9C6ADE", 1, "Exercise", mode,
        "Activity", "Now", "[\"Warm up for 5 minutes\",\"Do the main work\",\"Review and tidy up\"]"
      )
    )
  }
}
