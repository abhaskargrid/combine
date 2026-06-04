import React, { useState } from 'react';
import Login from '../components/Login';
import Register from '../components/Register';

export default function AuthPage({ onAuthSuccess }) {
  const [showRegister, setShowRegister] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 transition-colors duration-300 dark:bg-[#0b0c10] dark:text-white">
      <div className="flex min-h-screen items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">AI Harness</h1>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              {showRegister ? 'Create your account' : 'Login to continue'}
            </p>
          </div>

          {showRegister ? (
            <Register onRegister={onAuthSuccess} />
          ) : (
            <Login onLogin={onAuthSuccess} />
          )}

          <button
            className="mt-4 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-600 transition-all duration-200 hover:border-gray-300 hover:text-gray-900 dark:border-[#1f2937] dark:bg-[#13151a] dark:text-gray-300 dark:hover:border-[#374151] dark:hover:text-white shadow-sm dark:shadow-none"
            onClick={() => setShowRegister((value) => !value)}
          >
            {showRegister ? 'Already have an account? Login' : "Don't have an account? Register"}
          </button>
        </div>
      </div>
    </div>
  );
}
