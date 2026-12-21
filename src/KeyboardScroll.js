import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function useKeyboardHeight() {
  const [h, setH] = useState(0);
  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', (e) => setH(e.endCoordinates.height));
    const b = Keyboard.addListener('keyboardDidHide', () => setH(0));
    return () => { a.remove(); b.remove(); };
  }, []);
  return h;
}

const KeyboardScroll = forwardRef(function KeyboardScroll({ contentContainerStyle, onScroll, children, active = true, ...rest }, outer) {
  const ref = useRef(null);
  const offset = useRef(0);
  const kbTop = useRef(0);
  const [kb, setKb] = useState(0);
  const insets = useSafeAreaInsets();

  useImperativeHandle(outer, () => ({
    scrollTo: (...a) => ref.current && ref.current.scrollTo(...a),
    scrollToEnd: (...a) => ref.current && ref.current.scrollToEnd(...a),
  }));

  const reveal = useCallback(() => {
    const input = TextInput.State.currentlyFocusedInput ? TextInput.State.currentlyFocusedInput() : null;
    if (!input || !ref.current || !kbTop.current) return;
    input.measureInWindow((x, y, w, h) => {
      if (!h) return;
      const limit = kbTop.current - 120;
      if (y + h > limit) ref.current.scrollTo({ y: Math.max(0, offset.current + (y + h - limit)), animated: true });
    });
  }, []);

  useEffect(() => {
    if (!active) {
      kbTop.current = 0;
      setKb(0);
      return undefined;
    }
    const show = Keyboard.addListener('keyboardDidShow', (e) => {
      kbTop.current = e.endCoordinates.screenY;
      setKb(e.endCoordinates.height);
      setTimeout(reveal, 80);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => { kbTop.current = 0; setKb(0); });
    return () => { show.remove(); hide.remove(); };
  }, [active, reveal]);

  useEffect(() => {
    if (!kb) return undefined;
    const t = setInterval(reveal, 400);
    return () => clearInterval(t);
  }, [kb, reveal]);

  const base = StyleSheet.flatten(contentContainerStyle) || {};
  const bottom = (base.paddingBottom ?? base.padding ?? 0) + (kb > 0 ? kb : insets.bottom);
  return (
    <ScrollView
      ref={ref}
      keyboardShouldPersistTaps="handled"
      scrollEventThrottle={16}
      {...rest}
      onScroll={(e) => { offset.current = e.nativeEvent.contentOffset.y; if (onScroll) onScroll(e); }}
      contentContainerStyle={{ ...base, paddingBottom: bottom }}
    >
      {children}
    </ScrollView>
  );
});

export default KeyboardScroll;
