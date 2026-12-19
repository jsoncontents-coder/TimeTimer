package expo.modules.timeralarm

import android.app.*
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.os.*

class AlarmService : Service() {
  private var player: MediaPlayer? = null
  private var wl: PowerManager.WakeLock? = null
  private var started = false
  private var oldVol = -1

  override fun onBind(i: Intent?): IBinder? = null

  private fun attrs(): AudioAttributes = AudioAttributes.Builder()
    .setUsage(AudioAttributes.USAGE_ALARM)
    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
    .build()

  @Suppress("DEPRECATION")
  private fun vibrator(): Vibrator =
    if (Build.VERSION.SDK_INT >= 31) (getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager).defaultVibrator
    else getSystemService(Context.VIBRATOR_SERVICE) as Vibrator

  @Suppress("DEPRECATION")
  private fun startVibration() {
    try { vibrator().vibrate(VibrationEffect.createWaveform(longArrayOf(0, 700, 400), 0), attrs()) } catch (_: Exception) {}
  }

  private fun startSound() {
    try {
      val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
      val max = am.getStreamMaxVolume(AudioManager.STREAM_ALARM)
      val cur = am.getStreamVolume(AudioManager.STREAM_ALARM)
      if (cur < max * 6 / 10) { oldVol = cur; am.setStreamVolume(AudioManager.STREAM_ALARM, max * 7 / 10, 0) }
    } catch (_: Exception) {}
    val custom = CustomSound.file(this)
    if (custom.exists() && custom.length() > 0) {
      val cp = MediaPlayer()
      try {
        cp.setAudioAttributes(attrs())
        cp.setDataSource(custom.absolutePath)
        cp.isLooping = true
        cp.prepare()
        cp.start()
        player = cp
        return
      } catch (_: Exception) {
        try { cp.release() } catch (_: Exception) {}
      }
    }
    val uris = listOfNotNull(
      RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM),
      RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE),
      RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
    )
    for (u in uris) {
      val p = MediaPlayer()
      try {
        p.setAudioAttributes(attrs())
        p.setDataSource(this, u)
        p.isLooping = true
        p.prepare()
        p.start()
        player = p
        return
      } catch (_: Exception) {
        try { p.release() } catch (_: Exception) {}
      }
    }
    try {
      val p = MediaPlayer.create(this, R.raw.tt_alarm, attrs(), 0)
      if (p != null) { p.isLooping = true; p.start(); player = p }
    } catch (_: Exception) {}
  }

  override fun onStartCommand(i: Intent?, flags: Int, startId: Int): Int {
    val title = i?.getStringExtra("title") ?: "TimerScheduler"
    val body = i?.getStringExtra("body") ?: ""
    val mode = i?.getStringExtra("mode") ?: "both"
    val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    nm.createNotificationChannel(
      NotificationChannel("tt_alarm", "Alarm", NotificationManager.IMPORTANCE_HIGH).apply {
        setSound(null, null); enableVibration(false)
      }
    )
    val ai = Intent(this, AlarmActivity::class.java)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    if (i != null) ai.putExtras(i)
    val pi = PendingIntent.getActivity(this, 1, ai, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    val n = Notification.Builder(this, "tt_alarm")
      .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
      .setContentTitle(title).setContentText(body)
      .setCategory(Notification.CATEGORY_ALARM)
      .setOngoing(true)
      .setFullScreenIntent(pi, true)
      .setContentIntent(pi)
      .build()
    if (Build.VERSION.SDK_INT >= 29) startForeground(7, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
    else startForeground(7, n)

    if (!started) {
      started = true
      wl = (getSystemService(Context.POWER_SERVICE) as PowerManager)
        .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "tt:alarm").apply { acquire(60 * 60 * 1000L) }
      if (mode != "vibrate") startSound()
      if (mode != "sound") startVibration()
    }
    try { startActivity(ai) } catch (_: Exception) {}
    return START_NOT_STICKY
  }

  override fun onDestroy() {
    try { player?.stop() } catch (_: Exception) {}
    try { player?.release() } catch (_: Exception) {}
    player = null
    try { vibrator().cancel() } catch (_: Exception) {}
    if (oldVol >= 0) {
      try { (getSystemService(Context.AUDIO_SERVICE) as AudioManager).setStreamVolume(AudioManager.STREAM_ALARM, oldVol, 0) } catch (_: Exception) {}
    }
    wl?.let { if (it.isHeld) it.release() }
    super.onDestroy()
  }
}
