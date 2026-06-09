import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import AuthPage from './pages/AuthPage';
import LandingPage from './pages/LandingPage';
import { ThemeProvider } from './context/ThemeContext';

export default function App() {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('user');
    const token = localStorage.getItem('access_token');
    // If there is no token the session cannot make authenticated API calls.
    // Clear stale user data and require a fresh login.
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

  const handleAuthSuccess = (authData) => {
    // authData is the full AuthResponse: { user: {...}, session: { access_token, ... } }
    const user = authData.user ?? authData;  // guard against old callers
    setUser(user);
    localStorage.setItem('user', JSON.stringify(user));
    if (authData.session?.access_token) {
      localStorage.setItem('access_token', authData.session.access_token);
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('access_token');
  };

  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={!user ? <LandingPage /> : <Navigate to="/dashboard" replace />}
          />
          <Route
            path="/auth"
            element={!user ? <AuthPage onAuthSuccess={handleAuthSuccess} /> : <Navigate to="/dashboard" replace />}
          />
          <Route
            path="/dashboard"
            element={user ? <Dashboard user={user} onLogout={handleLogout} /> : <Navigate to="/" replace />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}
