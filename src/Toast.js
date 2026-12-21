import { useEffect, useRef, useState } from 'react';
import { Animated, Text } from 'react-native';

let show = null;
export const toast = (text) => { if (show) show(text); };

export default function ToastHost({ bottom = 80 }) {
  const [text, setText] = useState('');
  const fade = useRef(new Animated.Value(0)).current;
  const timer = useRef(null);
  useEffect(() => {
    show = (t) => {
      setText(t);
      clearTimeout(timer.current);
      Animated.timing(fade, { toValue: 1, duration: 180, useNativeDriver: true }).start();
      timer.current = setTimeout(() => Animated.timing(fade, { toValue: 0, duration: 300, useNativeDriver: true }).start(() => setText('')), 3600);
    };
    return () => { show = null; clearTimeout(timer.current); };
  }, []);
  if (!text) return null;
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', right: 12, bottom, maxWidth: '78%', opacity: fade, backgroundColor: 'rgba(28,36,33,0.94)', borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14 }}>
      <Text style={{ color: '#fff', fontSize: 13, lineHeight: 18 }}>{text}</Text>
    </Animated.View>
  );
}
