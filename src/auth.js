import { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile,
  sendPasswordResetEmail, signOut, GoogleAuthProvider, signInWithCredential, deleteUser,
} from 'firebase/auth';
import { collection, deleteDoc, doc, getDocs, query, where } from 'firebase/firestore';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { auth, db, configured } from './firebase';
import { GOOGLE_WEB_CLIENT_ID } from './config';

const Ctx = createContext({ user: null, ready: true, configured: false });
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!configured);
  useEffect(() => {
    if (!configured) return undefined;
    if (GOOGLE_WEB_CLIENT_ID) {
      try { GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID }); } catch (e) {}
    }
    return onAuthStateChanged(auth, (u) => { setUser(u); setReady(true); });
  }, []);
  return <Ctx.Provider value={{ user, ready, configured }}>{children}</Ctx.Provider>;
}

const MESSAGES = {
  'auth/invalid-credential': 'Wrong email or password.',
  'auth/wrong-password': 'Wrong email or password.',
  'auth/user-not-found': 'No account with that email. Try creating one.',
  'auth/email-already-in-use': 'That email already has an account. Try logging in.',
  'auth/weak-password': 'Use a password with at least 6 characters.',
  'auth/invalid-email': 'That email address does not look right.',
  'auth/network-request-failed': 'No internet connection. Try again.',
  'auth/too-many-requests': 'Too many tries. Wait a moment and try again.',
  'auth/requires-recent-login': 'For your security, sign in again first, then retry.',
};

export const authApi = {
  nice: (e) => (e && e.message === 'google' ? 'Google sign-in did not work (' + e.detail + '). Please use email for now, or tell support this code.' : MESSAGES[e && e.code] || 'Something went wrong. Please try again.'),

  signUp: async (email, password, name) => {
    const c = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name && name.trim()) await updateProfile(c.user, { displayName: name.trim() });
    return c.user;
  },

  signIn: async (email, password) => (await signInWithEmailAndPassword(auth, email.trim(), password)).user,

  google: async () => {
    const fail = (detail) => { const err = new Error('google'); err.detail = detail; return err; };
    if (!GOOGLE_WEB_CLIENT_ID) throw fail('the Web client ID is empty in config.js');
    let res;
    try {
      await GoogleSignin.hasPlayServices();
      res = await GoogleSignin.signIn();
    } catch (e) {
      if (e && e.code === statusCodes.SIGN_IN_CANCELLED) throw new Error('cancelled');
      throw fail('code ' + String((e && (e.code || e.message)) || 'unknown'));
    }
    if (res && res.type === 'cancelled') throw new Error('cancelled');
    const idToken = (res && res.data && res.data.idToken) || (res && res.idToken);
    if (!idToken) throw fail('no ID token');
    try {
      return (await signInWithCredential(auth, GoogleAuthProvider.credential(idToken))).user;
    } catch (e) {
      throw fail('Firebase ' + String((e && e.code) || 'error'));
    }
  },

  reset: (email) => sendPasswordResetEmail(auth, email.trim()),

  signOut: async () => {
    try { await GoogleSignin.signOut(); } catch (e) {}
    await signOut(auth);
  },

  // Account deletion (required by Google Play for apps that create accounts)
  remove: async () => {
    const u = auth.currentUser;
    if (!u) return;
    const snap = await getDocs(query(collection(db, 'shares'), where('ownerUid', '==', u.uid)));
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
    await deleteDoc(doc(db, 'backups', u.uid)).catch(() => {});
    await deleteUser(u);
  },
};
