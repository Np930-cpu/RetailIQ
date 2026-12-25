const ACCESS_TOKEN_KEY = 'retailq_access_token';
const REFRESH_TOKEN_KEY = 'retailq_refresh_token';
const USER_META_KEY = 'retailq_user_meta';

function getStorage() {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function decodeJwtPayload(token) {
  if (!token || typeof token !== 'string') return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const json = decodeURIComponent(
      atob(padded)
        .split('')
        .map((c) => `%${(`00${c.charCodeAt(0).toString(16)}`).slice(-2)}`)
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function isTokenExpired(token, skewSeconds = 10) {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== 'number') return true;
  const nowSeconds = Math.floor(Date.now() / 1000);
  return payload.exp <= nowSeconds + skewSeconds;
}

export const tokenStorage = {
  getAccessToken() {
    const storage = getStorage();
    return storage ? storage.getItem(ACCESS_TOKEN_KEY) : null;
  },

  getRefreshToken() {
    const storage = getStorage();
    return storage ? storage.getItem(REFRESH_TOKEN_KEY) : null;
  },

  getUserMeta() {
    const storage = getStorage();
    if (!storage) return null;
    const raw = storage.getItem(USER_META_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  setTokens({ access, refresh }) {
    const storage = getStorage();
    if (!storage) return;
    if (access) storage.setItem(ACCESS_TOKEN_KEY, access);
    if (refresh) storage.setItem(REFRESH_TOKEN_KEY, refresh);
  },

  setUserMeta(meta) {
    const storage = getStorage();
    if (!storage || !meta) return;
    storage.setItem(USER_META_KEY, JSON.stringify(meta));
  },

  clearAuth() {
    const storage = getStorage();
    if (!storage) return;
    storage.removeItem(ACCESS_TOKEN_KEY);
    storage.removeItem(REFRESH_TOKEN_KEY);
    storage.removeItem(USER_META_KEY);
  },
};
