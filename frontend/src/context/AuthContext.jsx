import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { authService } from '../services/authService';
import { decodeJwtPayload, isTokenExpired, tokenStorage } from '../utils/tokenStorage';

export const AuthContext = createContext(null);

function buildUserFromToken(accessToken, storedMeta) {
  const payload = decodeJwtPayload(accessToken);
  return {
    userId: payload?.user_id ?? null,
    username: storedMeta?.username || (payload?.user_id ? `User #${payload.user_id}` : 'Staff'),
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isStaffAccess, setIsStaffAccess] = useState(null);
  const lastExpiredToastRef = useRef(0);

  const handleSessionExpired = useCallback(() => {
    tokenStorage.clearAuth();
    setUser(null);
    setIsStaffAccess(null);
    const now = Date.now();
    if (now - lastExpiredToastRef.current > 3000) {
      lastExpiredToastRef.current = now;
      toast.error('Your session has expired. Please sign in again.');
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function bootstrapAuth() {
      const access = tokenStorage.getAccessToken();
      const refresh = tokenStorage.getRefreshToken();
      const meta = tokenStorage.getUserMeta();

      if (!access && !refresh) {
        if (active) setIsInitializing(false);
        return;
      }

      if (access && !isTokenExpired(access, 10)) {
        if (active) {
          setUser(buildUserFromToken(access, meta));
          setIsInitializing(false);
        }
        return;
      }

      if (refresh && !isTokenExpired(refresh, 5)) {
        try {
          const data = await authService.refresh(refresh);
          if (data?.access) {
            tokenStorage.setTokens({
              access: data.access,
              refresh: data.refresh || refresh,
            });
            if (active) {
              setUser(buildUserFromToken(data.access, meta));
            }
          } else {
            tokenStorage.clearAuth();
          }
        } catch {
          tokenStorage.clearAuth();
        } finally {
          if (active) setIsInitializing(false);
        }
        return;
      }

      tokenStorage.clearAuth();
      if (active) setIsInitializing(false);
    }

    bootstrapAuth();
    window.addEventListener('retailq:session-expired', handleSessionExpired);

    return () => {
      active = false;
      window.removeEventListener('retailq:session-expired', handleSessionExpired);
    };
  }, [handleSessionExpired]);

  const login = useCallback(async ({ username, password }) => {
    const data = await authService.login({ username, password });
    const { access, refresh } = data || {};
    if (!access || !refresh) {
      throw new Error('Invalid authentication response from server.');
    }

    tokenStorage.setTokens({ access, refresh });
    const meta = { username };
    tokenStorage.setUserMeta(meta);
    setUser(buildUserFromToken(access, meta));
    setIsStaffAccess(null);
    return data;
  }, []);

  const logout = useCallback(() => {
    tokenStorage.clearAuth();
    setUser(null);
    setIsStaffAccess(null);
    toast.success('Signed out successfully.');
  }, []);

  const reportStaffAccess = useCallback((allowed) => {
    setIsStaffAccess((prev) => {
      if (prev === allowed) return prev;
      return allowed;
    });
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isInitializing,
      isStaffAccess,
      login,
      logout,
      reportStaffAccess,
    }),
    [user, isInitializing, isStaffAccess, login, logout, reportStaffAccess]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
