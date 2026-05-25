import React, { useState } from 'react';
import { supabase } from '../api/client';

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    const { error, data } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      if (error.message.toLowerCase().includes('email not confirmed')) {
        setError(
          'This account exists but the email is not confirmed yet. Check your inbox, or disable Confirm email in Supabase during development.'
        );
      } else {
        setError(error.message);
      }
    } else {
      onLogin(data.user);
    }
  };

  return (
    <div className="w-full rounded-3xl border border-[#1f2937] bg-[#13151a] p-8 shadow-[0_20px_80px_rgba(0,0,0,0.35)]">
      <div className="mb-6">
        <h2 className="text-2xl font-semibold tracking-tight text-white">Login</h2>
      </div>

      <form onSubmit={handleLogin} className="space-y-4">
        <label className="block">
          <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">
            Email
          </span>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full rounded-xl border border-[#1f2937] bg-[#0b0c10] px-4 py-3 text-sm text-white outline-none transition focus:border-purple-500"
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">
            Password
          </span>
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full rounded-xl border border-[#1f2937] bg-[#0b0c10] px-4 py-3 text-sm text-white outline-none transition focus:border-purple-500"
          />
        </label>

        {error && (
          <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}

        <button
          type="submit"
          className="w-full rounded-xl bg-purple-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-purple-700"
        >
          Login
        </button>
      </form>
    </div>
  );
}
