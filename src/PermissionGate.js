import { Linking } from 'react-native';
import * as Notifications from 'expo-notifications';
import { requireNativeModule } from 'expo';

const Native = requireNativeModule('TimerAlarm');
const call = (name) => { try { return Native[name](); } catch (e) { return false; } };

export const readStatus = async () => {
  let notif = false;
  try { notif = (await Notifications.getPermissionsAsync()).granted; } catch (e) {}
  let n = { exact: true, fullScreen: true, battery: true };
  try { n = { ...n, ...JSON.parse(Native.permStatus()) }; } catch (e) {}
  return { notif, ...n };
};

export const askOne = async (key) => {
  try {
    if (key === 'notif') {
      const cur = await Notifications.getPermissionsAsync();
      if (cur.granted) return;
      if (cur.canAskAgain === false) { Linking.openSettings(); return; }
      const r = await Notifications.requestPermissionsAsync();
      if (!r.granted && r.canAskAgain === false) Linking.openSettings();
      return;
    }
    const fn = key === 'exact' ? 'openExact' : key === 'fullScreen' ? 'openFullScreen' : 'askBattery';
    if (!call(fn)) Linking.openSettings();
  } catch (e) {
    Linking.openSettings();
  }
};
