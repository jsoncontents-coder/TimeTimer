import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { askUpgrade, Crown } from './plus';
import { applyTheme, T, THEMES, THEME_NAMES } from './theme';
import GlowFrame from './GlowFrame';

const INK = '#1C2421';
const MUTED = '#7A8580';
const FX = [['none', 'None', 'A plain widget'], ['orbit', 'Orbit', 'A bright light orbits the edge'], ['waves', 'Glow waves', 'Two glowing waves ripple in from the edge']];
const GLOW = { green: '#7DFFC4', blue: '#9CC4FF', purple: '#D3B8FF', red: '#FFA3B6', dark: '#C9DCD3' };

const Head = ({ t }) => <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1, color: MUTED, marginTop: 24, marginBottom: 8, marginLeft: 4 }}>{t}</Text>;
const Row = ({ icon, color, title, value, crown, onPress }) => (
  <Pressable onPress={onPress} android_ripple={{ color: '#E6F9F0' }} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, minHeight: 60 }}>
    <View style={{ width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: color + '1F' }}><Ionicons name={icon} size={20} color={color} /></View>
    <View style={{ flex: 1, paddingVertical: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: INK }}>{title}</Text>
        {crown ? <Crown /> : null}
      </View>
      {!!value && <Text style={{ fontSize: 13, color: MUTED, marginTop: 2 }}>{value}</Text>}
    </View>
    <Ionicons name="chevron-forward" size={18} color="#B5BDB9" />
  </Pressable>
);
const Sheet = ({ visible, title, onClose, children }) => {
  const ins = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }} onPress={onClose}>
        <Pressable onPress={() => {}} style={{ backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 24 + ins.bottom, maxHeight: '88%' }}>
          <View style={{ alignItems: 'center', paddingTop: 10 }}><View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: '#DDD' }} /></View>
          <Text style={{ fontSize: 18, fontWeight: '700', color: INK, padding: 20, paddingBottom: 8 }}>{title}</Text>
          <ScrollView>{children}</ScrollView>
          <Pressable onPress={onClose} style={{ margin: 16, marginBottom: 0, padding: 14, borderRadius: 14, backgroundColor: T.g, alignItems: 'center' }}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>Done</Text></Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

export default function Appearance({ st, update }) {
  const [sheet, setSheet] = useState(null);
  const closeThen = (fn) => { setSheet(null); setTimeout(fn, 350); };
  const wTheme = THEMES[st.widgetTheme] ? st.widgetTheme : 'green';
  const fxNow = st.yearly && ['orbit', 'waves'].includes(st.widgetFx) ? st.widgetFx : 'none';
  const fxName = (FX.find((f) => f[0] === fxNow) || FX[0])[1];

  const pickApp = (k) => {
    if (!st.yearly) return closeThen(() => askUpgrade('yearly', 'App colors'));
    update({ appTheme: k });
    applyTheme(k);
  };
  const pickFx = (k) => {
    if (k !== 'none' && !st.yearly) return closeThen(() => askUpgrade('yearly', 'Animated widget frame'));
    update({ widgetFx: k });
  };

  return (
    <>
      <Head t="APPEARANCE" />
      <View style={{ backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#E8ECEA', overflow: 'hidden' }}>
        <Row icon="color-fill-outline" color={T.g} title="App color" crown={!st.yearly} value={st.yearly ? THEME_NAMES[T.id] : 'Yearly plan'} onPress={() => setSheet('app')} />
        <View style={{ height: 1, backgroundColor: '#EEF1EF', marginLeft: 66 }} />
        <Row icon="sparkles-outline" color="#9C6ADE" title="Widget frame" crown={!st.yearly} value={st.yearly ? fxName : 'Yearly plan'} onPress={() => setSheet('fx')} />
      </View>

      <Sheet visible={sheet === 'app'} title="App color" onClose={() => setSheet(null)}>
        <Text style={{ fontSize: 13, color: MUTED, paddingHorizontal: 20, paddingBottom: 6 }}>Changes the whole app. Part of the Yearly plan.</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, padding: 20 }}>
          {Object.keys(THEMES).map((k) => {
            const sel = st.yearly && T.id === k;
            return (
              <Pressable key={k} onPress={() => pickApp(k)} accessibilityLabel={THEME_NAMES[k]} style={{ alignItems: 'center', width: 64 }}>
                <View style={{ width: 56, height: 56, borderRadius: 28, borderWidth: 3, borderColor: sel ? INK : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: THEMES[k].g, alignItems: 'center', justifyContent: 'center' }}>
                    {sel && <Ionicons name="checkmark" size={24} color="#fff" />}
                  </View>
                  {!st.yearly && <View style={{ position: 'absolute', top: -4, right: -4, backgroundColor: '#fff', borderRadius: 10, padding: 2 }}><Crown size={14} /></View>}
                </View>
                <Text style={{ fontSize: 12, color: MUTED, marginTop: 6 }}>{THEME_NAMES[k]}</Text>
              </Pressable>
            );
          })}
        </View>
      </Sheet>

      <Sheet visible={sheet === 'fx'} title="Widget frame" onClose={() => setSheet(null)}>
        <Text style={{ fontSize: 13, color: MUTED, paddingHorizontal: 20, paddingBottom: 6 }}>A glowing frame around your home screen widget. Part of the Yearly plan. Everyone can preview.</Text>
        {FX.map(([k, name, sub]) => {
          const sel = fxNow === k;
          const mock = (
            <View style={{ backgroundColor: THEMES[wTheme].g, borderRadius: 22, padding: 12, justifyContent: 'center', height: 78 }}>
              <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 10, fontWeight: '700' }}>NEXT TASK</Text>
              <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>Maths homework</Text>
              <Text style={{ color: '#fff', fontSize: 12 }}>in 25:10</Text>
            </View>
          );
          return (
            <Pressable key={k} onPress={() => pickFx(k)} style={{ marginHorizontal: 20, marginBottom: 14, padding: 12, borderRadius: 18, borderWidth: 2, borderColor: sel ? T.g : '#E8ECEA' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: INK }}>{name}</Text>
                {k !== 'none' && !st.yearly && <Crown />}
                {sel && <Ionicons name="checkmark-circle" size={18} color={T.g} style={{ marginLeft: 'auto' }} />}
              </View>
              {k === 'none' ? mock : <GlowFrame color={GLOW[wTheme]} kind={k} style={{ borderRadius: 22 }}>{mock}</GlowFrame>}
              <Text style={{ fontSize: 12, color: MUTED, marginTop: 8 }}>{sub}</Text>
            </Pressable>
          );
        })}
      </Sheet>
    </>
  );
}
