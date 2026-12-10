package expo.modules.timeralarm

import android.app.AlarmManager
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import org.json.JSONObject

object Perms {
  fun status(c: Context): String {
    val o = JSONObject()
    val am = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    o.put("exact", if (Build.VERSION.SDK_INT >= 31) am.canScheduleExactAlarms() else true)
    val nm = c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    o.put("fullScreen", if (Build.VERSION.SDK_INT >= 34) nm.canUseFullScreenIntent() else true)
    val pm = c.getSystemService(Context.POWER_SERVICE) as PowerManager
    o.put("battery", pm.isIgnoringBatteryOptimizations(c.packageName))
    return o.toString()
  }

  private fun go(c: Context, i: Intent): Boolean {
    return try { c.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); true } catch (_: Exception) { false }
  }

  fun askBattery(c: Context): Boolean {
    val uri = Uri.parse("package:" + c.packageName)
    return go(c, Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, uri)) ||
      go(c, Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
  }

  fun openExact(c: Context): Boolean {
    if (Build.VERSION.SDK_INT < 31) return false
    return go(c, Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + c.packageName)))
  }

  fun openFullScreen(c: Context): Boolean {
    if (Build.VERSION.SDK_INT < 34) return false
    return go(c, Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:" + c.packageName)))
  }
}
