import React, { useState } from 'react';
import { authApi } from '../api/authApi';

export default function Register({ onRegister }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    try {
      const data = await authApi.signup(email, password);

      if (data.session) {
        onRegister(data.user);
        return;
      }

      setNotice(
        'Account created, but email confirmation is required before login. Check your inbox, or disable Confirm email in Supabase while developing locally.'
      );
    } catch (err) {
      if (err.message.toLowerCase().includes('rate limit')) {
        setError(
          'Supabase email rate limit exceeded. The built-in email sender only allows a very small number of emails. Wait and try again, or disable email confirmation in Supabase for local development.'
        );
      } else {
        setError(err.message);
      }
    }
  };

  return (
    <div className="w-full rounded-3xl border border-[#1f2937] bg-[#13151a] p-8 shadow-[0_20px_80px_rgba(0,0,0,0.35)]">
      <div className="mb-6">
        <h2 className="text-2xl font-semibold tracking-tight text-white">Register</h2>
      </div>

      <form onSubmit={handleRegister} className="space-y-4">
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

        {notice && (
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
            {notice}
          </div>
        )}

        <button
          type="submit"
          className="w-full rounded-xl bg-purple-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-purple-700"
        >
          Register
        </button>
      </form>
    </div>
  );
}
