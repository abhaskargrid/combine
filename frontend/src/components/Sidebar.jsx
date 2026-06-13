import React from 'react';
import { MessageSquare, Trash2, Hexagon, Plus, LogOut } from 'lucide-react';

export default function Sidebar({ activeSession, activeSessionLabel, onNewSession, onClearChat, onSelectSession, sessions = [], isLoadingSessions, onLogout }) {

  const navItems = [
    { icon: MessageSquare, label: 'Chat', active: true },
  ];

  return (
    <div className="flex flex-col h-full bg-transparent p-4 transition-colors duration-300">
      {/* Brand area */}
      <div className="flex items-center gap-3 mb-8 px-2">
        <div className="bg-sky-50/80 border border-sky-100/60 dark:bg-sky-500/5 dark:border-sky-500/20 p-2 rounded-xl flex items-center justify-center shadow-sm shadow-sky-500/5">
          <Hexagon size={24} className="text-sky-500 fill-sky-500/10" />
        </div>
        <div>
          <h1 className="text-gray-900 dark:text-white font-black text-base tracking-wide leading-none uppercase bg-gradient-to-r from-sky-600 via-blue-500 to-cyan-500 dark:from-sky-400 dark:via-blue-400 dark:to-cyan-400 bg-clip-text text-transparent">AI Harness</h1>
          <p className="text-[9px] text-slate-500 dark:text-gray-400 uppercase tracking-widest font-semibold mt-1">Simulation Copilot</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="space-y-1.5 mb-6">
        {navItems.map((item, idx) => (
          <button
            key={idx}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-300 hover:translate-x-1 ${
              item.active
                ? 'bg-white/90 border border-slate-200/50 text-sky-600 dark:bg-[#1a1d27]/70 dark:text-white dark:border-gray-800/40 shadow-md shadow-sky-500/5'
                : 'text-slate-500 hover:bg-slate-100/50 hover:text-slate-900 dark:text-gray-400 dark:hover:bg-[#1a1d27]/40 dark:hover:text-white'
            }`}
          >
            <item.icon size={18} className={item.active ? 'text-sky-500 dark:text-sky-400' : 'text-slate-400 dark:text-gray-500'} />
            {item.label}
          </button>
        ))}
      </nav>

      {/* Sessions Container */}
      <div className="flex-1 flex flex-col min-h-0 mb-4 rounded-2xl border border-slate-200/30 bg-white/40 dark:border-gray-800/30 dark:bg-[#101422]/20 p-3.5 transition-all duration-300 shadow-sm backdrop-blur-md">
        <div className="mb-3 flex items-center justify-between flex-shrink-0">
          <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400 dark:text-gray-500">Saved Sessions</span>
          <span className="text-[9px] bg-slate-200/60 dark:bg-gray-800/60 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded-md font-extrabold">{sessions.length}</span>
        </div>
        <div className="flex-1 space-y-1.5 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-transparent">
          {isLoadingSessions ? (
            <div className="space-y-2 flex-1">
              <div className="h-[42px] bg-slate-200/50 dark:bg-[#1f2937]/50 rounded-xl w-full"></div>
              <div className="h-[42px] bg-slate-200/50 dark:bg-[#1f2937]/50 rounded-xl w-full"></div>
            </div>
          ) : sessions.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <p className="w-full rounded-xl border border-dashed border-slate-200/60 dark:border-gray-850/40 px-3 py-5 text-[11px] text-slate-400 dark:text-gray-500 text-center">
                No saved sessions yet. Create one to begin.
              </p>
            </div>
          ) : (
            sessions.map((session, index) => {
              const isActive = session.id === activeSession;
              return (
                <button
                  key={session.id}
                  onClick={() => onSelectSession?.(session.id)}
                  style={{ animationDelay: `${index * 50}ms` }}
                  className={`w-full rounded-xl border py-2.5 px-3 text-left transition-all duration-300 hover:translate-x-0.5 cursor-pointer ${
                    isActive
                      ? 'border-y-transparent border-r-transparent border-l-2 border-l-sky-500 bg-sky-500/10 text-sky-700 dark:text-white dark:bg-sky-500/5 shadow-sm shadow-sky-500/5'
                      : 'border-transparent bg-slate-50/20 text-slate-650 hover:bg-slate-100/40 dark:bg-transparent dark:text-gray-450 dark:hover:bg-white/5 dark:hover:text-white'
                  }`}
                >
                  <div className={`text-xs font-semibold truncate ${isActive ? 'text-sky-600 dark:text-sky-400' : 'text-slate-700 dark:text-gray-400'}`}>
                    {session.project_name || `Session ${sessions.length - index}`}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Footer Area */}
      <div className="mt-auto">
        <div className="bg-white/50 rounded-2xl p-4 border border-slate-200/30 dark:bg-[#101422]/20 dark:border-gray-800/30 mb-4 transition-all duration-300 shadow-sm backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2.5">
            <span className={`w-2 h-2 rounded-full ${activeSession ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]' : 'bg-gray-400 dark:bg-gray-600'}`}></span>
            <span className="text-[10px] font-bold text-slate-600 dark:text-gray-400 uppercase tracking-wider">Active State</span>
          </div>
          <div className="space-y-0.5">
             <p className="text-[9px] text-slate-400 dark:text-gray-500 font-semibold uppercase tracking-wider">Session Indicator</p>
             <p className="text-xs font-bold text-slate-700 dark:text-gray-300 truncate">{activeSessionLabel}</p>
          </div>
        </div>
        
        <div className="flex gap-2">
          <button 
            onClick={onClearChat}
            disabled={!activeSession}
            className="flex items-center justify-center gap-1.5 flex-1 py-3 border border-rose-200 text-rose-600 bg-rose-50/20 rounded-xl hover:bg-rose-50 dark:border-red-900/40 dark:text-red-400 dark:hover:bg-red-900/20 text-xs font-bold transition-all duration-200 disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer active:scale-95"
          >
            <Trash2 size={14} /> Clear
          </button>
          <button 
            onClick={onNewSession}
            className="flex items-center justify-center gap-1.5 flex-1 py-3 bg-sky-600 text-white rounded-xl hover:bg-sky-700 text-xs font-bold transition-all duration-200 shadow-md shadow-sky-600/10 active:scale-[0.97] cursor-pointer"
          >
            <Plus size={14} /> New
          </button>
        </div>

        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-1.5 py-2.5 mt-3 rounded-xl border border-slate-200/50 text-slate-400 hover:text-rose-500 hover:border-rose-200 hover:bg-rose-50/30 dark:border-gray-800/40 dark:text-gray-500 dark:hover:text-rose-400 dark:hover:border-rose-900/40 dark:hover:bg-rose-950/10 text-[10px] font-bold transition-all duration-200 cursor-pointer"
          title="Log out of AI Harness"
        >
          <LogOut size={13} /> Log Out
        </button>
      </div>
    </div>
  );
}
