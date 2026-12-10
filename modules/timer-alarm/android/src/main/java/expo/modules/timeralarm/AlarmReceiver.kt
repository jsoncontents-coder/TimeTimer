package expo.modules.timeralarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class AlarmReceiver : BroadcastReceiver() {
  override fun onReceive(c: Context, i: Intent) {
    if (i.action == Alarms.FIRE) {
      c.startForegroundService(Intent(c, AlarmService::class.java).putExtras(i))
    } else {
      Alarms.set(c, c.getSharedPreferences("tt_alarms", 0).getString("items", "[]")!!)
    }
  }
}
