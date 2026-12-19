import { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile,
  sendPasswordResetEmail, signOut, GoogleAuthProvider, signInWithCredential, deleteUser,
  updatePassword, reauthenticateWithCredential, EmailAuthProvider, verifyBeforeUpdateEmail, linkWithCredential,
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
  'auth/invalid-credential': 'Wrong email or password. If you signed up with Google, use Continue with Google, then set a password in your profile.',
  'auth/provider-already-linked': 'This account already has a password.',
  'auth/credential-already-in-use': 'That email is already used by another account.',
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
  nice: (e) => (e && e.message === 'google' ? 'Google sign-in is not available right now. Please sign in with your email instead.' : MESSAGES[e && e.code] || 'Something went wrong. Please try again.'),

  signUp: async (email, password, name) => {
    const c = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
    if (name && name.trim()) await updateProfile(c.user, { displayName: name.trim() });
    return c.user;
  },

  signIn: async (email, password) => (await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password)).user,

  hasPassword: (u) => !!u && (u.providerData || []).some((p) => p.providerId === 'password'),
  updateName: async (name) => { await updateProfile(auth.currentUser, { displayName: name.trim() }); },
  changePassword: async (current, next) => {
    const u = auth.currentUser;
    await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, current));
    await updatePassword(u, next);
  },
  setPassword: async (next) => {
    const u = auth.currentUser;
    await linkWithCredential(u, EmailAuthProvider.credential(u.email, next));
  },
  changeEmail: async (current, email) => {
    const u = auth.currentUser;
    await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, current));
    await verifyBeforeUpdateEmail(u, email.trim().toLowerCase());
  },

  google: async () => {
    const fail = (detail) => { console.log('Google sign-in:', detail); const err = new Error('google'); err.detail = detail; return err; };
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

  reset: (email) => sendPasswordResetEmail(auth, email.trim().toLowerCase()),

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
