import { MaterialCommunityIcons } from '@expo/vector-icons';

export const FREE_LIMIT = 15;

export const atLimit = (st, key) => !st.plus && (st[key] || []).length >= FREE_LIMIT;

export const Crown = ({ size = 16 }) => <MaterialCommunityIcons name="crown" size={size} color="#F0A030" />;

let handler = null;
export const setUpgradeHandler = (fn) => { handler = fn; };
export const askUpgrade = (kind, what, prefix) => { if (handler) handler({ kind, what, prefix }); };
