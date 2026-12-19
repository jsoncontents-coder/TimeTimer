import { Alert } from 'react-native';

const eu = global.ErrorUtils;
const prev = eu && eu.getGlobalHandler && eu.getGlobalHandler();
if (eu) {
  eu.setGlobalHandler((e, isFatal) => {
    try { Alert.alert('TimerScheduler error', String((e && e.message) || e).slice(0, 700)); } catch (x) {}
    if (prev) setTimeout(() => prev(e, isFatal), 20000);
  });
}
