package expo.modules.timeralarm

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class TimerAlarmModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("TimerAlarm")
    Function("setAlarms") { json: String -> Alarms.set(appContext.reactContext!!, json) }
    Function("test") { mode: String -> Alarms.test(appContext.reactContext!!, mode) }
    Function("is24") { android.text.format.DateFormat.is24HourFormat(appContext.reactContext!!) }
    Function("setSound") { uri: String -> CustomSound.save(appContext.reactContext!!, uri) }
    Function("clearSound") { CustomSound.clear(appContext.reactContext!!) }
    Function("previewSound") { uri: String -> CustomSound.preview(appContext.reactContext!!, uri) }
    Function("stopPreview") { CustomSound.stopPreview() }
    Function("setWidget") { json: String -> TaskWidget.save(appContext.reactContext!!, json) }
    Function("permStatus") { Perms.status(appContext.reactContext!!) }
    Function("askBattery") { Perms.askBattery(appContext.reactContext!!) }
    Function("openExact") { Perms.openExact(appContext.reactContext!!) }
    Function("openFullScreen") { Perms.openFullScreen(appContext.reactContext!!) }
  }
}
