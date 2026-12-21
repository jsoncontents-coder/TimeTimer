import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';

export default function GlowFrame({ color = '#7DFFC4', radius = 22, style, children, kind = 'orbit' }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const p = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    p.setValue(0);
    const loop = Animated.loop(Animated.timing(p, { toValue: 1, duration: kind === 'waves' ? 2600 : 4200, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [kind]);

  const path = useMemo(() => {
    const { w, h } = box;
    const at = (offset, size) => {
      const q = Animated.modulo(Animated.add(p, 1 - offset), 1);
      return {
        transform: [
          { translateX: q.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [-size / 2, w - size / 2, w - size / 2, -size / 2, -size / 2] }) },
          { translateY: q.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [-size / 2, -size / 2, h - size / 2, h - size / 2, -size / 2] }) },
        ],
      };
    };
    return at;
  }, [box.w, box.h]);

  const abs = { position: 'absolute', left: 0, top: 0 };
  const glow = p.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] });
  const ready = box.w > 0;

  return (
    <View style={style} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {children}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
        <View style={{ position: 'absolute', left: 1, right: 1, top: 1, bottom: 1, borderRadius: radius, borderWidth: 1, borderColor: color + '44' }} />
        {kind === 'waves' && [[0, 2, 1], [0.5, 6, 0.5]].map(([off, bw, a], i) => {
          const q = Animated.modulo(Animated.add(p, 1 - off), 1);
          return (
            <Animated.View key={i} style={{
              position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: radius, borderWidth: bw, borderColor: color,
              opacity: q.interpolate({ inputRange: [0, 1], outputRange: [a, 0] }),
              transform: [{ scale: q.interpolate({ inputRange: [0, 1], outputRange: [1, 0.86] }) }],
            }} />
          );
        })}
        {ready && kind === 'orbit' && (
          <>
            {[[0, 10, 1], [0.03, 7, 0.6], [0.06, 5, 0.35]].map(([off, size, a], i) => (
              <Animated.View key={i} style={[abs, path(off, size), { width: size, height: size, borderRadius: size / 2, backgroundColor: color, opacity: a }]} />
            ))}
          </>
        )}
      </View>
    </View>
  );
}
