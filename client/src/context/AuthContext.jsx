import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  TOKEN_STORAGE_KEY,
  fetchCurrentUser,
  loginDemoUser,
  loginUser,
  registerUser,
  updateUserPreferences,
} from '../api/subscriptions';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const persistToken = (token) => {
    try {
      if (token) {
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
      } else {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
      }
    } catch {
      // Ignore storage restrictions
    }
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      let existingToken = null;
      try {
        existingToken = localStorage.getItem(TOKEN_STORAGE_KEY);
      } catch {
        existingToken = null;
      }

      if (!existingToken) {
        if (active) setAuthLoading(false);
        return;
      }

      try {
        const res = await fetchCurrentUser();
        if (active) setUser(res.user);
      } catch {
        persistToken(null);
        if (active) setUser(null);
      } finally {
        if (active) setAuthLoading(false);
      }
    };

    init();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const res = await loginUser(credentials);
    persistToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await registerUser(payload);
    persistToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const enterDemo = useCallback(async () => {
    const res = await loginDemoUser();
    persistToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    persistToken(null);
    setUser(null);
  }, []);

  const savePreferences = useCallback(async (updates) => {
    const res = await updateUserPreferences(updates);
    setUser(res.user);
    return res.user;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        isAuthenticated: Boolean(user),
        login,
        register,
        enterDemo,
        logout,
        savePreferences,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
