import { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile,
  sendPasswordResetEmail, signOut, GoogleAuthProvider, signInWithCredential, deleteUser,
} from 'firebase/auth';
import { collection, deleteDoc, doc, getDocs, query, where } from 'firebase/firestore';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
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
  nice: (e) => MESSAGES[e && e.code] || 'Something went wrong. Please try again.',

  signUp: async (email, password, name) => {
    const c = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name && name.trim()) await updateProfile(c.user, { displayName: name.trim() });
    return c.user;
  },

  signIn: async (email, password) => (await signInWithEmailAndPassword(auth, email.trim(), password)).user,

  google: async () => {
    await GoogleSignin.hasPlayServices();
    const res = await GoogleSignin.signIn();
    if (res && res.type === 'cancelled') throw new Error('cancelled');
    const idToken = (res && res.data && res.data.idToken) || (res && res.idToken);
    if (!idToken) throw new Error('cancelled');
    const credential = GoogleAuthProvider.credential(idToken);
    return (await signInWithCredential(auth, credential)).user;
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
