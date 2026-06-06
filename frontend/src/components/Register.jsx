import React, { useState } from 'react';
import { authApi } from '../api/authApi';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';

export default function Register({ onRegister, isSlidingPanel = false }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
    <div className={isSlidingPanel ? "w-full p-8 md:p-12 bg-transparent" : "w-full rounded-3xl border border-gray-200 bg-white p-8 shadow-lg dark:border-[#1f2937] dark:bg-[#13151a] dark:shadow-[0_20px_80px_rgba(0,0,0,0.35)]"}>
      <div className="mb-6">
        <h2 className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-sky-600 via-blue-500 to-cyan-500 dark:from-sky-400 dark:to-cyan-400 bg-clip-text text-transparent animate-gradient-text">
          Create Account
        </h2>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Start building and optimizing simulation workflows
        </p>
      </div>

      <form onSubmit={handleRegister} className="space-y-4">
        <div>
          <span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 dark:text-gray-500">
            Email Address
          </span>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-gray-400 dark:text-gray-500">
              <Mail size={16} />
            </div>
            <input
              type="email"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-xl border border-gray-200 bg-gray-50/50 pl-11 pr-4 py-3 text-sm text-gray-900 outline-none transition duration-200 focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 focus:bg-white dark:border-[#1f2937] dark:bg-[#0b0c10]/50 dark:text-white dark:focus:bg-transparent dark:focus:border-sky-500/30"
            />
          </div>
        </div>

        <div>
          <span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 dark:text-gray-500">
            Password
          </span>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-gray-400 dark:text-gray-500">
              <Lock size={16} />
            </div>
            <input
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full rounded-xl border border-gray-200 bg-gray-50/50 pl-11 pr-11 py-3 text-sm text-gray-900 outline-none transition duration-200 focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 focus:bg-white dark:border-[#1f2937] dark:bg-[#0b0c10]/50 dark:text-white dark:focus:bg-transparent dark:focus:border-sky-500/30"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 flex items-center pr-4 text-gray-400 hover:text-sky-500 dark:text-gray-500 dark:hover:text-sky-400 transition-colors"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-xs text-rose-600 dark:text-rose-200">
            {error}
          </div>
        )}

        {notice && (
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-700 dark:text-emerald-100">
            {notice}
          </div>
        )}

        <button
          type="submit"
          className="w-full rounded-xl bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 py-3 text-sm font-bold text-white transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-sky-500/40 shadow-lg shadow-sky-600/10 hover:shadow-sky-600/20 cursor-pointer"
        >
          Register
        </button>
      </form>
    </div>
  );
}
