import { useEffect, useRef } from 'react';
import { View, Image, Animated, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const W = 56, H = 56, BAND = 14;
const logo = require('../../assets/company-logo-green.png');

export default function Splash({ onDone }) {
  const y = useRef(new Animated.Value(-BAND)).current;
  useEffect(() => {
    Animated.loop(Animated.timing(y, { toValue: H, duration: 1100, useNativeDriver: true })).start();
    const t = setTimeout(onDone, 2800);
    return () => clearTimeout(t);
  }, []);
  return (
    <View style={s.root}>
      <View style={s.icon}><Ionicons name="stopwatch" size={60} color="#fff" /></View>
      <Text style={s.app}>TimerScheduler</Text>
      <Text style={s.brand}>Hyspa</Text>
      <View style={s.logo}>
        <Image source={logo} style={[s.img, { opacity: 0.35 }]} resizeMode="contain" />
        <Animated.View style={[s.band, { transform: [{ translateY: y }] }]}>
          <Animated.Image source={logo} style={[s.img, { transform: [{ translateY: Animated.multiply(y, -1) }] }]} resizeMode="contain" />
        </Animated.View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E2A1F', alignItems: 'center', justifyContent: 'center' },
  icon: { width: 110, height: 110, borderRadius: 30, backgroundColor: '#00C16E', alignItems: 'center', justifyContent: 'center' },
  app: { fontSize: 24, fontWeight: '600', color: '#fff', marginTop: 16 },
  brand: { position: 'absolute', bottom: 22, fontSize: 15, fontWeight: '700', letterSpacing: 2, color: '#fff' },
  logo: { position: 'absolute', bottom: 48, width: W, height: H, overflow: 'hidden' },
  img: { position: 'absolute', left: 0, top: 0, width: W, height: H },
  band: { position: 'absolute', left: 0, top: 0, width: W, height: BAND, overflow: 'hidden' },
});
