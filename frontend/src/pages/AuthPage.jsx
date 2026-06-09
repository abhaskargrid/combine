import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  ArrowLeft,
  Sun,
  Moon,
  Hexagon
} from 'lucide-react';
import Login from '../components/Login';
import Register from '../components/Register';
import { useTheme } from '../context/ThemeContext';

export default function AuthPage({ onAuthSuccess }) {
  const navigate = useNavigate();
  const [showRegister, setShowRegister] = useState(false);
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 transition-colors duration-300 dark:bg-[#0b0c10] dark:text-white relative grid-pattern dark:dark-grid-pattern flex flex-col items-center justify-center p-6 overflow-y-auto">
      {/* Large drifting background orbs */}
      <div className="absolute top-[10%] left-[5%] w-[500px] h-[500px] bg-sky-500/8 rounded-full blur-[80px] pointer-events-none dark:bg-sky-600/5 animate-orb-drift" />
      <div className="absolute bottom-[5%] right-[8%] w-[400px] h-[400px] bg-cyan-500/8 rounded-full blur-[80px] pointer-events-none dark:bg-cyan-500/5 animate-orb-drift-alt" />
      <div className="absolute top-[50%] left-[60%] w-[300px] h-[300px] bg-blue-500/6 rounded-full blur-[60px] pointer-events-none dark:bg-blue-500/4 animate-float-slow" />

      {/* Back navigation */}
      <div className="absolute top-6 left-6 z-10 animate-fade-in" style={{ animationDelay: '200ms' }}>
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-sky-600 dark:hover:text-sky-400 bg-white/80 dark:bg-[#13151a]/80 backdrop-blur border border-gray-200 dark:border-[#1f2937] rounded-xl transition-all duration-300 shadow-sm hover:scale-[1.02] hover:shadow-md hover:border-sky-200 dark:hover:border-sky-900 cursor-pointer"
        >
          <ArrowLeft size={16} /> Back to Product Vision
        </button>
      </div>

      {/* Theme toggle in auth mode */}
      <div className="absolute top-6 right-6 z-10 animate-fade-in" style={{ animationDelay: '200ms' }}>
        <button
          onClick={toggleTheme}
          className="p-2.5 rounded-xl border border-gray-200 bg-white/80 dark:bg-[#13151a]/80 dark:border-[#1f2937] text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white backdrop-blur transition-all duration-300 hover:rotate-12 active:scale-95 shadow-sm cursor-pointer"
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>

      {/* Desktop Sliding Dual Panel Container */}
      <div className="hidden md:block w-[768px] max-w-full min-h-[520px] bg-white rounded-[32px] border border-gray-200 shadow-2xl dark:bg-[#13151a] dark:border-[#1f2937] dark:shadow-[0_20px_80px_rgba(0,0,0,0.35)] relative overflow-hidden z-10 animate-card-enter animate-border-pulse">
        {/* Shine sweep overlay */}
        <div className="auth-shine-overlay" />

        {/* Sign In Side */}
        <div className={`absolute top-0 left-0 w-1/2 h-full flex flex-col justify-center transition-all duration-700 ease-in-out z-10 ${showRegister ? 'translate-x-[100%] opacity-0 pointer-events-none scale-[0.97]' : 'translate-x-0 opacity-100 scale-100'
          }`}>
          <Login onLogin={onAuthSuccess} isSlidingPanel={true} />
        </div>

        {/* Sign Up Side */}
        <div className={`absolute top-0 left-0 w-1/2 h-full flex flex-col justify-center transition-all duration-700 ease-in-out z-10 ${showRegister ? 'translate-x-[100%] opacity-100 scale-100' : 'translate-x-0 opacity-0 pointer-events-none scale-[0.97]'
          }`}>
          <Register onRegister={onAuthSuccess} isSlidingPanel={true} />
        </div>

        {/* Overlay Cover Container */}
        <div className={`absolute top-0 left-1/2 w-1/2 h-full overflow-hidden transition-all duration-700 ease-in-out z-20 ${showRegister ? 'translate-x-[-100%]' : 'translate-x-0'
          }`}>
          {/* Sliding Cover Panel Background */}
          <div className={`absolute top-0 left-[-100%] w-[200%] h-full bg-gradient-to-br from-sky-500 via-blue-600 to-cyan-500 dark:from-[#0d1017] dark:via-[#16203a] dark:to-[#1f3768] text-white transition-all duration-700 ease-in-out ${showRegister ? 'translate-x-[50%]' : 'translate-x-0'
            }`}>

            {/* Animated orbs inside the cover panel */}
            <div className="absolute top-[-20%] left-[10%] w-48 h-48 bg-white/10 rounded-full blur-3xl animate-orb-drift pointer-events-none" />
            <div className="absolute bottom-[-10%] right-[5%] w-64 h-64 bg-cyan-200/10 rounded-full blur-3xl animate-orb-drift-alt pointer-events-none" />
            <div className="absolute top-1/2 left-[35%] w-32 h-32 bg-sky-200/10 rounded-full blur-2xl animate-float-alt pointer-events-none" />

            {/* Left Side Cover Content */}
            <div className={`absolute top-0 left-0 w-1/2 h-full flex flex-col items-center justify-center p-12 text-center transition-all duration-700 ${showRegister ? 'translate-x-0 opacity-100' : 'translate-x-[-20%] opacity-0 pointer-events-none'
              }`}>
              <div className={`mb-5 bg-white/10 p-4 rounded-2xl backdrop-blur-md border border-white/10 shadow-inner transition-all duration-700 delay-75 transform ${showRegister ? 'translate-y-0 opacity-100 scale-100 rotate-0' : '-translate-y-6 opacity-0 scale-75 rotate-12'}`}>
                <Hexagon size={38} className="text-white fill-white/20 animate-spin-slow" />
              </div>
              <h3 className={`text-2xl font-black mb-3 transition-all duration-700 delay-150 transform ${showRegister ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0'}`}>
                Welcome Back!
              </h3>
              <p className={`text-xs text-white/70 leading-relaxed mb-8 max-w-[200px] transition-all duration-700 delay-[225ms] transform ${showRegister ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0'}`}>
                Sign in to reconnect with your AI simulation environment and monitoring workflows.
              </p>
              <button
                onClick={() => setShowRegister(false)}
                className={`px-8 py-3 bg-white/10 backdrop-blur-sm border-2 border-white/80 text-white text-sm font-bold rounded-2xl hover:bg-white hover:text-sky-600 hover:scale-[1.04] active:scale-[0.96] transition-all duration-300 transform cursor-pointer ${showRegister ? 'translate-y-0 opacity-100 delay-300' : '-translate-y-4 opacity-0'} shadow-lg shadow-black/10 letter-spacing-wide`}
              >
                Sign In
              </button>
            </div>

            {/* Right Side Cover Content */}
            <div className={`absolute top-0 right-0 w-1/2 h-full flex flex-col items-center justify-center p-12 text-center transition-all duration-700 ${showRegister ? 'translate-x-[20%] opacity-0 pointer-events-none' : 'translate-x-0 opacity-100'
              }`}>
              <div className={`mb-5 bg-white/10 p-4 rounded-2xl backdrop-blur-md border border-white/10 shadow-inner transition-all duration-700 delay-75 transform ${!showRegister ? 'translate-y-0 opacity-100 scale-100 rotate-0' : '-translate-y-6 opacity-0 scale-75 rotate-[-12deg]'}`}>
                <Sparkles size={38} className="text-white fill-white/20 animate-pulse" />
              </div>
              <h3 className={`text-2xl font-black mb-3 transition-all duration-700 delay-150 transform ${!showRegister ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0'}`}>
                Hello, Simulation Engineer!
              </h3>
              <p className={`text-xs text-white/70 leading-relaxed mb-8 max-w-[200px] transition-all duration-700 delay-[225ms] transform ${!showRegister ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0'}`}>
                Sign up to unlock natural language modeling, auto-generated SimTalk, and autonomous optimization sweeps.
              </p>
              <button
                onClick={() => setShowRegister(true)}
                className={`px-8 py-3 bg-white/10 backdrop-blur-sm border-2 border-white/80 text-white text-sm font-bold rounded-2xl hover:bg-white hover:text-sky-600 hover:scale-[1.04] active:scale-[0.96] transition-all duration-300 transform cursor-pointer ${!showRegister ? 'translate-y-0 opacity-100 delay-300' : '-translate-y-4 opacity-0'} shadow-lg shadow-black/10`}
              >
                Sign Up
              </button>
            </div>

          </div>
        </div>
      </div>

      {/* Mobile / Tablet Responsive Fallback Container */}
      <div className="block md:hidden w-full max-w-md relative z-10 my-auto py-16 animate-card-enter">
        <div className="mb-6 text-center flex flex-col items-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-sky-500/20 bg-sky-500/5 text-xs text-sky-600 dark:text-sky-400 mb-3 font-medium tracking-wide animate-fade-in">
            <Sparkles size={12} /> Live Developer Preview
          </div>
          <div className="flex items-center gap-3 mb-2 justify-center">
            <div className="bg-sky-50 border border-sky-200 dark:bg-transparent dark:border-sky-500/30 p-1.5 rounded-lg flex items-center justify-center">
              <Hexagon size={24} className="text-sky-500 fill-sky-500/20 animate-spin-slow" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-sky-600 via-blue-500 to-cyan-500 dark:from-sky-400 dark:to-cyan-400 bg-clip-text text-transparent animate-gradient-text">AI HARNESS</h1>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 transition-all duration-300">
            {showRegister ? 'Create your industrial simulator account' : 'Login to start optimization'}
          </p>
        </div>

        <div key={showRegister ? 'register-mobile' : 'login-mobile'} className="animate-tab-slide">
          {showRegister ? (
            <Register onRegister={onAuthSuccess} />
          ) : (
            <Login onLogin={onAuthSuccess} />
          )}
        </div>

        <button
          className="mt-4 w-full rounded-2xl border border-gray-200 bg-white px-4 py-3.5 text-sm font-medium text-gray-600 transition-all duration-300 hover:border-sky-300 hover:text-sky-600 hover:scale-[1.01] dark:border-[#1f2937] dark:bg-[#13151a] dark:text-gray-300 dark:hover:border-sky-800 dark:hover:text-sky-400 shadow-sm dark:shadow-none active:scale-[0.98] cursor-pointer"
          onClick={() => setShowRegister((value) => !value)}
        >
          {showRegister ? 'Already have an account? Log in' : "Don't have an account? Register"}
        </button>
      </div>
    </div>
  );
}
