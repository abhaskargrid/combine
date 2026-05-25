import React, { useState } from 'react';
import Dashboard from './pages/Dashboard';
import Login from './components/Login';
import Register from './components/Register';

export default function App() {
  const [user, setUser] = useState(null);
  const [showRegister, setShowRegister] = useState(false);

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0b0c10] text-white">
        <div className="flex min-h-screen items-center justify-center px-6 py-12">
          <div className="w-full max-w-md">
            <div className="mb-6 text-center">
              <h1 className="text-2xl font-semibold tracking-tight text-white">AI Harness</h1>
              <p className="mt-2 text-sm text-gray-500">
                {showRegister ? 'Create your account' : 'Login to continue'}
              </p>
            </div>

            {showRegister ? (
              <Register onRegister={setUser} />
            ) : (
              <Login onLogin={setUser} />
            )}

            <button
              className="mt-4 w-full rounded-xl border border-[#1f2937] bg-[#13151a] px-4 py-3 text-sm text-gray-300 transition hover:border-[#374151] hover:text-white"
              onClick={() => setShowRegister((value) => !value)}
            >
              {showRegister ? 'Already have an account? Login' : "Don't have an account? Register"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <Dashboard user={user} />;
}
