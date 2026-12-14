import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, getAuthToken, setAuthToken } from '../utils/api';

const AuthContext = createContext(null);
const USER_CACHE_KEY = 'formfit_auth_user';

function readCachedUser() {
  try {
    if (!getAuthToken()) return null;
    const raw = localStorage.getItem(USER_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCachedUser(userObj) {
  try {
    if (userObj) localStorage.setItem(USER_CACHE_KEY, JSON.stringify(userObj));
    else localStorage.removeItem(USER_CACHE_KEY);
  } catch {}
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readCachedUser());
  const [profile, setProfile] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [shouldShowWelcomePopup, setShouldShowWelcomePopup] = useState(false);

  const dismissWelcomePopup = useCallback(() => {
    setShouldShowWelcomePopup(false);
  }, []);

  const refreshProfile = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      writeCachedUser(null);
      setUser(null);
      setProfile(null);
      setMetrics(null);
      setLoading(false);
      return null;
    }

    try {
      const meRes = await api.me();
      writeCachedUser(meRes.user);
      setUser(meRes.user);
      setProfile(meRes.profile);
      const calcRes = await api.getCalculator();
      setMetrics(calcRes.metrics);
      return meRes;
    } catch (err) {
      if (err.status === 401) {
        setAuthToken('');
        writeCachedUser(null);
        setUser(null);
        setProfile(null);
        setMetrics(null);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (email, password) => {
    const res = await api.login({ email, password });
    setAuthToken(res.token);
    writeCachedUser(res.user);
    setUser(res.user);
    setProfile(res.profile);
    setShouldShowWelcomePopup(true);
    try {
      const calcRes = await api.getCalculator();
      setMetrics(calcRes.metrics);
    } catch {}
    return res;
  };

  const register = async (name, email, password) => {
    const res = await api.register({ name, email, password });
    setAuthToken(res.token);
    writeCachedUser(res.user);
    setUser(res.user);
    setProfile(res.profile);
    setShouldShowWelcomePopup(true);
    try {
      const calcRes = await api.getCalculator();
      setMetrics(calcRes.metrics);
    } catch {}
    return res;
  };

  const logout = () => {
    setAuthToken('');
    writeCachedUser(null);
    setUser(null);
    setProfile(null);
    setMetrics(null);
    setShouldShowWelcomePopup(false);
  };

  const saveProfile = async (payload) => {
    const res = await api.updateProfile(payload);
    setProfile(res.profile);
    if (res.metrics) setMetrics(res.metrics);
    if (payload.name && user) {
      setUser(prev => ({ ...prev, name: payload.name }));
    }
    return res;
  };

  const updateTargets = async (payload) => {
    const res = await api.updateNutritionTargets(payload);
    setProfile(res.profile);
    setMetrics(res.metrics);
    return res;
  };

  return (
    <AuthContext.Provider value={{
      user,
      profile,
      metrics,
      loading,
      isAuthenticated: Boolean(user) || Boolean(getAuthToken()),
      shouldShowWelcomePopup,
      dismissWelcomePopup,
      login,
      register,
      logout,
      refreshProfile,
      saveProfile,
      updateTargets
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
