import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../services/auth.api';
import { clearStoredTokens, getStoredAccessToken } from '../services/apiClient';
import { UserProfile } from '../types/nikah.types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  toastMessage: string;
  showToast: (msg: string) => void;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (input: {
    fullName: string;
    email: string;
    phone: string;
    cnic?: string;
    password: string;
  }) => Promise<UserProfile>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string>('');

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(''), 3600);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const refreshUser = useCallback(async () => {
    const token = getStoredAccessToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await authApi.me();
      setUser(me);
    } catch {
      clearStoredTokens();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await authApi.login(email, password);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(
    async (input: {
      fullName: string;
      email: string;
      phone: string;
      cnic?: string;
      password: string;
    }) => {
      const res = await authApi.register(input);
      setUser(res.user);
      return res.user;
    },
    []
  );

  const logout = useCallback(async () => {
    await authApi.logout();
    setUser(null);
    showToast('Signed out successfully.');
  }, [showToast]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        toastMessage,
        showToast,
        login,
        register,
        logout,
        refreshUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
