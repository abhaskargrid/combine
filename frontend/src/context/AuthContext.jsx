import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('user');
    const token = localStorage.getItem('access_token');
    if (!token) {
      localStorage.removeItem('user');
      return null;
    }
    try {
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (e) {
      console.error('Failed to parse user session', e);
      return null;
    }
  });

  const [token, setToken] = useState(() => localStorage.getItem('access_token'));

  const login = useCallback((authData) => {
    const userData = authData.user ?? authData;
    const accessToken = authData.session?.access_token ?? authData.access_token;
    
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
    
    if (accessToken) {
      setToken(accessToken);
      localStorage.setItem('access_token', accessToken);
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('user');
    localStorage.removeItem('access_token');
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      console.warn('Authentication expired or unauthorized. Logging out.');
      logout();
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, [logout]);

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
