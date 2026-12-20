import { useEffect, useState } from 'react';
import { Alert, Image, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import ActionSheet from './ActionSheet';
import { T } from './theme';

const G = '#00C16E';
const KEY = 'tt_avatar';
// The picture is kept on this phone only (its own storage key), never uploaded.
let cache = null;
let loaded = false;
const subs = new Set();
const set = async (v) => {
  cache = v;
  subs.forEach((f) => f(v));
  try { if (v) await AsyncStorage.setItem(KEY, v); else await AsyncStorage.removeItem(KEY); } catch (e) {}
};
const useAvatar = () => {
  const [v, setV] = useState(cache);
  useEffect(() => {
    subs.add(setV);
    if (!loaded) { loaded = true; AsyncStorage.getItem(KEY).then((r) => { cache = r; subs.forEach((f) => f(r)); }).catch(() => {}); } else setV(cache);
    return () => subs.delete(setV);
  }, []);
  return v;
};

// size: circle size. editable: show the + button and let people change the picture.
export default function Avatar({ size = 72, editable = false, onPress }) {
  const img = useAvatar();
  const [sheet, setSheet] = useState(false);
  const [bad, setBad] = useState(false);
  useEffect(() => { setBad(false); }, [img]);

  const take = async (camera) => {
    try {
      let res;
      if (camera) {
        const p = await ImagePicker.requestCameraPermissionsAsync();
        if (!p.granted) return Alert.alert('Camera permission needed', 'Allow camera access in your phone settings to take a photo.');
        res = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.2, base64: true });
      } else {
        res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.2, base64: true });
      }
      const a = !res.canceled && res.assets && res.assets[0];
      if (!a || !a.base64) return;
      if (a.base64.length > 1500000) return Alert.alert('Photo is too large', 'Please choose a smaller photo.');
      set('data:image/jpeg;base64,' + a.base64);
    } catch (e) {
      Alert.alert('Could not open it', 'Try again.');
    }
  };
  const actions = [
    { label: 'Choose from gallery', icon: 'images-outline', onPress: () => take(false) },
    { label: 'Take a photo', icon: 'camera-outline', onPress: () => take(true) },
    ...(img ? [{ label: 'Remove picture (blank)', icon: 'trash-outline', danger: true, onPress: () => set(null) }] : []),
  ];

  return (
    <View style={{ width: size, height: size }}>
      <Pressable disabled={!onPress} onPress={onPress} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: T.light, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {img && !bad
          ? <Image source={{ uri: img }} onError={() => setBad(true)} style={{ width: size, height: size }} />
          : <Ionicons name="person" size={size * 0.55} color={T.g} />}
      </Pressable>
      {editable && (
        <>
          <Pressable onPress={() => setSheet(true)} hitSlop={8} accessibilityLabel="Change profile picture"
            style={{ position: 'absolute', right: -2, bottom: -2, width: size * 0.36, height: size * 0.36, borderRadius: size * 0.18, backgroundColor: T.g, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="add" size={size * 0.24} color="#fff" />
          </Pressable>
          <ActionSheet visible={sheet} title="Profile picture" actions={actions} onClose={() => setSheet(false)} />
        </>
      )}
    </View>
  );
}
