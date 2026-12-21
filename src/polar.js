// Polar payments: talks to your payment backend (see backend/ and POLAR-SETUP.md).
// Everything here is inactive unless POLAR_BACKEND_URL is set.
import { useEffect, useRef } from 'react';
import { Linking } from 'react-native';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from './firebase';
import { useAuth } from './auth';
import { POLAR_BACKEND_URL } from './config';

export const polarReady = () => !!POLAR_BACKEND_URL;

async function ask(path, body) {
  const u = auth && auth.currentUser;
  if (!u) throw new Error('Sign in first.');
  const token = await u.getIdToken();
  const r = await fetch(POLAR_BACKEND_URL + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify(body || {}),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.url) throw new Error(d.error || 'Something went wrong. Try again.');
  return d.url;
}

// plan: 'monthly' | 'yearly'. Opens the secure Polar checkout in the browser.
export const polarCheckout = async (plan) => Linking.openURL(await ask('/checkout', { plan }));
// Opens Polar's page where the customer can cancel or update the subscription.
export const polarPortal = async () => Linking.openURL(await ask('/portal'));

// Mount once in App.js. Keeps st.plusPolar in sync with the server and turns Plus on/off.
export default function PolarHost({ st, update }) {
  const { user, ready } = useAuth();
  const uid = user ? user.uid : null;
  const was = useRef(!!st.plusPolar);

  useEffect(() => {
    if (!polarReady() || !ready) return undefined;
    if (!uid || !db) { update({ plusPolar: false, plusPolarYearly: false }); return undefined; }
    return onSnapshot(
      doc(db, 'plus', uid),
      (s) => {
        if (s.metadata.fromCache && !s.exists()) return;
        const d = s.exists() ? s.data() : null;
        const on = !!(d && d.active && (!d.until || new Date(d.until).getTime() > Date.now()));
        update({ plusPolar: on, plusPolarYearly: on && d.interval === 'year' });
      },
      () => {} // offline: keep what we have
    );
  }, [uid, ready]);

  useEffect(() => {
    if (!polarReady()) return;
    if (st.plusPolar && !st.plus) update({ plus: true });
    if (was.current && !st.plusPolar && st.plus) update({ plus: false });
    was.current = !!st.plusPolar;
  }, [st.plusPolar, st.plus]);

  return null;
}
