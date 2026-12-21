import { Text, useWindowDimensions } from 'react-native';

export default function AppName({ style, suffix = '', small = 360 }) {
  const { width } = useWindowDimensions();
  const compact = width < small;
  return <Text style={[style, compact && { textAlign: 'center' }]}>{compact ? 'Timer\nScheduler' : 'TimerScheduler'}{suffix}</Text>;
}
