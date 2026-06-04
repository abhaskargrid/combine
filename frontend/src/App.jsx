import React, { useState } from 'react';
import Dashboard from './pages/Dashboard';
import AuthPage from './pages/AuthPage';
import { ThemeProvider } from './context/ThemeContext';

export default function App() {
  const [user, setUser] = useState(null);

  return (
    <ThemeProvider>
      {!user ? (
        <AuthPage onAuthSuccess={setUser} />
      ) : (
        <Dashboard user={user} />
      )}
    </ThemeProvider>
  );
}
