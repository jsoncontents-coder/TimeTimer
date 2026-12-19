package expo.modules.timeralarm

import android.content.Context
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.net.Uri
import java.io.File

object CustomSound {
  private const val NAME = "custom_alarm_sound"
  private var preview: MediaPlayer? = null

  fun file(c: Context): File = File(c.filesDir, NAME)

  fun save(c: Context, uri: String): Boolean = try {
    c.contentResolver.openInputStream(Uri.parse(uri))!!.use { input ->
      file(c).outputStream().use { out -> input.copyTo(out) }
    }
    file(c).length() > 0
  } catch (_: Exception) {
    false
  }

  fun clear(c: Context) {
    try { file(c).delete() } catch (_: Exception) {}
  }

  fun preview(c: Context, uri: String): Boolean {
    stopPreview()
    return try {
      val p = MediaPlayer()
      p.setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build())
      p.setDataSource(c, Uri.parse(uri))
      p.setOnCompletionListener { stopPreview() }
      p.prepare()
      p.start()
      preview = p
      true
    } catch (_: Exception) {
      stopPreview()
      false
    }
  }

  fun stopPreview() {
    try { preview?.stop() } catch (_: Exception) {}
    try { preview?.release() } catch (_: Exception) {}
    preview = null
  }
}
