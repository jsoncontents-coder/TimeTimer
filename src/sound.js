import { requireNativeModule } from 'expo';
import * as DocumentPicker from 'expo-document-picker';

const Native = requireNativeModule('TimerAlarm');

export async function pickSoundFile() {
  const r = await DocumentPicker.getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true });
  if (r.canceled || !r.assets || !r.assets[0]) return null;
  return { uri: r.assets[0].uri, name: r.assets[0].name || 'Custom sound' };
}
export const previewSound = (uri) => { try { return !!Native.previewSound(uri); } catch (e) { return false; } };
export const stopPreview = () => { try { Native.stopPreview(); } catch (e) {} };
export const applySound = (uri) => { try { return !!Native.setSound(uri); } catch (e) { return false; } };
export const clearAlarmSound = () => { try { Native.clearSound(); } catch (e) {} };
