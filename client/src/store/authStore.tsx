import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { AUTH_TOKEN_KEY, AUTH_UNAUTHORIZED_EVENT } from '../lib/axios.js';
import { IAuthUser, ILoginPayload, IRegisterPayload } from '../types/index.js';
import { useToast } from './toastStore.js';

interface AuthContextType {
  user: IAuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: ILoginPayload) => Promise<IAuthUser>;
  register: (payload: IRegisterPayload) => Promise<IAuthUser>;
  logout: (silent?: boolean) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { addToast } = useToast();
  const [user, setUser] = useState<IAuthUser | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(AUTH_TOKEN_KEY));
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(localStorage.getItem(AUTH_TOKEN_KEY)));

  const clearSession = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const storedToken = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!storedToken) {
      clearSession();
      setIsLoading(false);
      return;
    }

    try {
      const response = await api.get('/auth/me');
      const fetchedUser = response.data?.data?.user as IAuthUser | undefined;
      if (fetchedUser) {
        setUser(fetchedUser);
        setToken(storedToken);
      } else {
        clearSession();
      }
    } catch {
      clearSession();
    } finally {
      setIsLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession();
      addToast('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', 'info');
    };
    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => {
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    };
  }, [clearSession, addToast]);

  const login = useCallback(
    async (payload: ILoginPayload): Promise<IAuthUser> => {
      const response = await api.post('/auth/login', payload);
      const { token: nextToken, user: nextUser } = response.data.data as {
        token: string;
        user: IAuthUser;
      };
      localStorage.setItem(AUTH_TOKEN_KEY, nextToken);
      setToken(nextToken);
      setUser(nextUser);
      addToast(
        nextUser.role === 'admin'
          ? `Chào mừng quản trị viên ${nextUser.name}!`
          : `Chào mừng ${nextUser.name} trở lại FastFood!`,
        'success'
      );
      return nextUser;
    },
    [addToast]
  );

  const register = useCallback(
    async (payload: IRegisterPayload): Promise<IAuthUser> => {
      const response = await api.post('/auth/register', payload);
      const { token: nextToken, user: nextUser } = response.data.data as {
        token: string;
        user: IAuthUser;
      };
      localStorage.setItem(AUTH_TOKEN_KEY, nextToken);
      setToken(nextToken);
      setUser(nextUser);
      addToast(`Đăng ký thành công! Chào mừng ${nextUser.name} đến với FastFood.`, 'success');
      return nextUser;
    },
    [addToast]
  );

  const logout = useCallback(
    (silent = false) => {
      clearSession();
      if (!silent) {
        addToast('Bạn đã đăng xuất thành công.', 'info');
      }
    },
    [clearSession, addToast]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        isLoading,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
