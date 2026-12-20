import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';

export default function GlowFrame({ kind, color = '#7DFFC4', radius = 22, style, children }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const p = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    p.setValue(0);
    const t = (to, ms, easing) => Animated.timing(p, { toValue: to, duration: ms, easing, useNativeDriver: true });
    const run = kind === 'neon'
      ? Animated.sequence([t(1, 900, Easing.inOut(Easing.quad)), t(0, 900, Easing.inOut(Easing.quad))])
      : t(1, kind === 'eclipse' ? 7000 : 4200, Easing.linear);
    const loop = Animated.loop(run);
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
        {kind === 'neon' && (
          <>
            <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: radius, borderWidth: 7, borderColor: color + '26', opacity: glow }} />
            <Animated.View style={{ position: 'absolute', left: 2, right: 2, top: 2, bottom: 2, borderRadius: radius - 2, borderWidth: 4, borderColor: color + '66', opacity: glow }} />
            <Animated.View style={{ position: 'absolute', left: 4, right: 4, top: 4, bottom: 4, borderRadius: radius - 4, borderWidth: 1.5, borderColor: color, opacity: glow }} />
          </>
        )}
        {kind === 'orbit' && (
          <>
            <View style={{ position: 'absolute', left: 1, right: 1, top: 1, bottom: 1, borderRadius: radius, borderWidth: 1, borderColor: color + '44' }} />
            {ready && [[0, 10, 1], [0.03, 7, 0.6], [0.06, 5, 0.35]].map(([off, size, a], i) => (
              <Animated.View key={i} style={[abs, path(off, size), { width: size, height: size, borderRadius: size / 2, backgroundColor: color, opacity: a }]} />
            ))}
          </>
        )}
        {kind === 'eclipse' && ready && (
          <>
            <View style={{ position: 'absolute', left: 1, right: 1, top: 1, bottom: 1, borderRadius: radius, borderWidth: 1, borderColor: color + '33' }} />
            {[[0, 1], [0.5, 0.6]].map(([off, k], i) => (
              <Animated.View key={i} style={[abs, path(off, 52 * k), { width: 52 * k, height: 52 * k, alignItems: 'center', justifyContent: 'center' }]}>
                <Animated.View style={{ position: 'absolute', width: 52 * k, height: 52 * k, borderRadius: 26 * k, backgroundColor: color + '2E', opacity: glow }} />
                <View style={{ width: 34 * k, height: 34 * k, borderRadius: 17 * k, borderWidth: 3, borderColor: color }} />
                <View style={{ position: 'absolute', width: 26 * k, height: 26 * k, borderRadius: 13 * k, backgroundColor: '#0A1712' }} />
              </Animated.View>
            ))}
          </>
        )}
      </View>
    </View>
  );
}
