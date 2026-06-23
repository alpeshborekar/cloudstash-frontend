import React, { useState, useEffect } from 'react';
import client from '../api/client';
import type { User } from '../types';
import { AuthContext, ThemeContext } from './AuthThemeContexts';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('cloudstash_token'));
  const [loading, setLoading] = useState<boolean>(true);

  const refreshUser = async () => {
    await Promise.resolve();
    const activeToken = localStorage.getItem('cloudstash_token');
    if (!activeToken) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const response = await client.get('/auth/me');
      setUser(response.data);
    } catch (error) {
      console.error('Failed to fetch user context:', error);
      // Client interceptor handles 401, but we reset state here just in case
      setUser(null);
      setToken(null);
      localStorage.removeItem('cloudstash_token');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refreshUser();
  }, [token]);

  const login = async (email: string, password: string) => {
    const response = await client.post('/auth/login', { email, password });
    const { token: receivedToken, user: receivedUser } = response.data;
    localStorage.setItem('cloudstash_token', receivedToken);
    setToken(receivedToken);
    setUser(receivedUser);
  };

  const register = async (email: string, password: string) => {
    const response = await client.post('/auth/register', { email, password });
    const { token: receivedToken, user: receivedUser } = response.data;
    localStorage.setItem('cloudstash_token', receivedToken);
    setToken(receivedToken);
    setUser(receivedUser);
  };

  const logout = () => {
    localStorage.removeItem('cloudstash_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const stored = localStorage.getItem('cloudstash_theme');
    if (stored === 'light' || stored === 'dark') return stored;
    // Default to dark mode as it fits premium styling
    return 'dark';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('cloudstash_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

