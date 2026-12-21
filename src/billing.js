import { useEffect } from 'react';
import { Platform } from 'react-native';
import Purchases from 'react-native-purchases';
import { REVENUECAT_ANDROID_KEY, ENTITLEMENT } from './config';
import { useAuth } from './auth';

export const billingReady = () => Platform.OS === 'android' && !!REVENUECAT_ANDROID_KEY;

let started = false;
export async function initBilling(uid) {
  if (!billingReady()) return;
  if (!started) {
    Purchases.configure({ apiKey: REVENUECAT_ANDROID_KEY, appUserID: uid || null });
    started = true;
    return;
  }
  if (uid) await Purchases.logIn(uid);
  else { try { await Purchases.logOut(); } catch (e) {} }
}

export const hasPlus = (info) => !!(info && info.entitlements && info.entitlements.active && info.entitlements.active[ENTITLEMENT]);
export const isYearly = (info) => {
  const e = info && info.entitlements && info.entitlements.active && info.entitlements.active[ENTITLEMENT];
  return !!(e && /year|annual/i.test(e.productIdentifier || ''));
};

export function watchPlus(cb) {
  if (!billingReady()) return () => {};
  const fn = (info) => { if (!info) return; cb(hasPlus(info), isYearly(info)); };
  Purchases.addCustomerInfoUpdateListener(fn);
  Purchases.getCustomerInfo().then(fn).catch(() => {});
  return () => { try { Purchases.removeCustomerInfoUpdateListener(fn); } catch (e) {} };
}

export async function loadPackages() {
  const offerings = await Purchases.getOfferings();
  return (offerings.current && offerings.current.availablePackages) || [];
}
export async function buy(pkg) {
  const r = await Purchases.purchasePackage(pkg);
  return hasPlus(r.customerInfo);
}
export async function restore() {
  return hasPlus(await Purchases.restorePurchases());
}

// Keeps st.plus in sync with the store. Mount once, near the top of the app.
export default function BillingHost({ update }) {
  const { user, ready } = useAuth();
  const uid = user ? user.uid : null;
  useEffect(() => {
    if (!ready || !billingReady()) return undefined;
    let off = () => {};
    let alive = true;
    initBilling(uid)
      .then(() => { if (alive) off = watchPlus((plus, yearly) => update({ plus, plusYearly: plus && yearly })); })
      .catch(() => {});
    return () => { alive = false; off(); };
  }, [ready, uid]);
  return null;
}
