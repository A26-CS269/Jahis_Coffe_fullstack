import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [recovering, setRecovering] = useState(true);

  const recoverSession = useCallback(async () => {
    setRecovering(true);
    try {
      const res = await apiRequest('/auth/me');
      setUser(res.data?.user || null);
    } catch {
      localStorage.removeItem('kopikita_token');
      setUser(null);
    } finally {
      setRecovering(false);
    }
  }, []);

  useEffect(() => {
    recoverSession();
  }, [recoverSession]);

  const login = useCallback(async (email, password) => {
    const res = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res.data?.token) {
      localStorage.setItem('kopikita_token', res.data.token);
    }
    setUser(res.data?.user || null);
    return res.data?.user;
  }, []);

  const register = useCallback(async (name, email, password) => {
    const res = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    if (res.data?.token) {
      localStorage.setItem('kopikita_token', res.data.token);
    }
    setUser(res.data?.user || null);
    return res.data?.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } finally {
      localStorage.removeItem('kopikita_token');
      setUser(null);
    }
  }, []);

  const loginGoogle = useCallback(async (credential) => {
    const res = await apiRequest('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    });
    if (res.data?.token) {
      localStorage.setItem('kopikita_token', res.data.token);
    }
    setUser(res.data?.user || null);
    return res.data?.user;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        recovering,
        login,
        register,
        loginGoogle,
        logout,
        recoverSession,
        isStaff: user ? ['cashier', 'admin'].includes(user.role) : false,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider');
  }
  return ctx;
}
