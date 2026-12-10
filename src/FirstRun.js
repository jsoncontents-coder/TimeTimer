import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { requireNativeModule } from 'expo';

const Native = requireNativeModule('TimerAlarm');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default function FirstRun({ st, update, ready }) {
  useEffect(() => {
    if (!ready || st.permAsked || !st.authSeen) return;
    (async () => {
      try {
        const cur = await Notifications.getPermissionsAsync();
        if (!cur.granted && cur.canAskAgain !== false) await Notifications.requestPermissionsAsync();
      } catch (e) {}
      await wait(800);
      try {
        const s = JSON.parse(Native.permStatus());
        if (!s.battery) Native.askBattery();
      } catch (e) {}
      update({ permAsked: true });
    })();
  }, [ready, st.authSeen]);
  return null;
}
