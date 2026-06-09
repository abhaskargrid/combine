import React from 'react';
import { MessageSquare, Folder, Box, Activity, BarChart2, History, Settings, Trash2, Hexagon, Plus, LogOut } from 'lucide-react';

export default function Sidebar({ activeSession, activeSessionLabel, onNewSession, onClearChat, onSelectSession, sessions = [], isLoadingSessions, onLogout }) {

  const navItems = [
    { icon: MessageSquare, label: 'Chat', active: true },
    // { icon: Folder, label: 'Projects' },
    // { icon: Box, label: 'Models' },
    // { icon: Activity, label: 'Simulations' },
    // { icon: BarChart2, label: 'Results' },
    //{ icon: History, label: 'History' },
    // { icon: Settings, label: 'Settings' },
  ];

  return (
    <div className="flex flex-col h-full bg-gray-50 border-r border-slate-200/50 dark:bg-[#0b0c10] dark:border-none p-4 transition-colors duration-300">
      <div className="flex items-center gap-3 mb-8 px-2">
        <div className="bg-sky-50 border border-sky-100 dark:bg-transparent dark:border-sky-500/30 p-1.5 rounded-lg flex items-center justify-center">
          <Hexagon size={24} className="text-sky-500 fill-sky-500/10 animate-spin-slow" />
        </div>
        <div>
          <h1 className="text-gray-900 dark:text-white font-bold text-lg leading-tight tracking-tight">AI Harness</h1>
          <p className="text-[10px] text-slate-500 dark:text-gray-400">Industrial Simulation Copilot</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1">
        {navItems.map((item, idx) => (
          <button
            key={idx}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
              item.active
                ? 'bg-white text-sky-600 border border-slate-200/80 shadow-sm shadow-slate-100/50 dark:bg-[#1a1d27] dark:text-white dark:border-[#1f2937] dark:shadow-none'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-gray-400 dark:hover:bg-[#1a1d27]/50 dark:hover:text-white'
            }`}
          >
            <item.icon size={18} className={item.active ? 'text-sky-500 dark:text-sky-400' : 'text-slate-400 dark:text-gray-500'} />
            {item.label}
          </button>
        ))}
      </nav>

      <div className="mb-4 rounded-xl border border-slate-200/60 bg-white/70 dark:border-[#1f2937] dark:bg-[#13151a] p-3 transition-colors duration-300 shadow-sm shadow-slate-100/50 dark:shadow-none">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 dark:text-gray-400">Sessions</span>
          <span className="text-[10px] bg-slate-100 dark:bg-[#1f2937] text-slate-600 dark:text-slate-400 px-1.5 py-0.5 rounded-md font-semibold">{sessions.length}</span>
        </div>
        <div className="max-h-44 space-y-2 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700 scrollbar-track-transparent">
          {isLoadingSessions ? (
            <div className="space-y-2 animate-pulse">
              <div className="h-[42px] bg-slate-200/50 dark:bg-[#1f2937]/50 rounded-xl w-full"></div>
              <div className="h-[42px] bg-slate-200/50 dark:bg-[#1f2937]/50 rounded-xl w-full"></div>
              <div className="h-[42px] bg-slate-200/50 dark:bg-[#1f2937]/50 rounded-xl w-full"></div>
            </div>
          ) : sessions.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-200 dark:border-[#1f2937] px-3 py-4 text-xs text-slate-400 dark:text-gray-500 text-center">
              No saved sessions yet. Create one to start storing chat history.
            </p>
          ) : (
            sessions.map((session, index) => {
              const isActive = session.id === activeSession;
              return (
                <button
                  key={session.id}
                  onClick={() => onSelectSession?.(session.id)}
                  className={`w-full rounded-xl border px-3 py-3 text-left transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'border-sky-500/20 bg-sky-50/60 text-sky-700 dark:border-sky-500/40 dark:bg-sky-500/10 dark:text-white'
                      : 'border-slate-100 bg-slate-50/50 text-slate-600 hover:border-slate-200 hover:bg-slate-100/40 hover:text-slate-900 dark:border-[#1f2937] dark:bg-[#0f1117] dark:text-gray-300 dark:hover:border-[#374151] dark:hover:text-white'
                  }`}
                >
                  <div className={`text-xs font-semibold ${isActive ? 'text-sky-700 dark:text-white' : 'text-slate-700 dark:text-gray-300'}`}>
                    {session.project_name || `Session ${sessions.length - index}`}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="mt-auto">
        <div className="bg-white/80 rounded-xl p-4 border border-slate-200/60 dark:bg-[#13151a] dark:border-[#1f2937] mb-4 transition-colors duration-300 shadow-sm shadow-slate-100/50 dark:shadow-none">
          <div className="flex items-center gap-2 mb-3">
            <span className={`w-2 h-2 rounded-full ${activeSession ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' : 'bg-gray-400 dark:bg-gray-600'}`}></span>
            <span className="text-xs font-bold text-slate-700 dark:text-white">Active Session</span>
          </div>
          <div className="space-y-1">
             <p className="text-[10px] text-slate-400 dark:text-gray-500 font-medium">Session</p>
             <p className="text-xs font-semibold text-slate-700 dark:text-gray-300 truncate">{activeSessionLabel}</p>
          </div>
        </div>
        
        <div className="flex gap-2">
          <button 
            onClick={onClearChat}
            disabled={!activeSession}
            className="flex items-center justify-center gap-2 flex-1 py-3 border border-rose-200 text-rose-600 bg-rose-50/20 rounded-xl hover:bg-rose-50 dark:border-red-900/50 dark:text-red-500 dark:hover:bg-red-900/20 text-sm font-semibold transition-all duration-200 disabled:opacity-50 disabled:hover:bg-transparent cursor-pointer"
          >
            <Trash2 size={16} /> Clear
          </button>
          <button 
            onClick={onNewSession}
            className="flex items-center justify-center gap-2 flex-1 py-3 bg-sky-600 text-white rounded-xl hover:bg-sky-700 text-sm font-semibold transition-all duration-200 shadow-md shadow-sky-600/10 active:scale-[0.98] cursor-pointer"
          >
            <Plus size={16} /> New
          </button>
        </div>

        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 py-2.5 mt-2 rounded-xl border border-slate-200/60 text-slate-400 hover:text-rose-500 hover:border-rose-200 hover:bg-rose-50/30 dark:border-[#1f2937] dark:text-gray-500 dark:hover:text-rose-400 dark:hover:border-rose-900/40 dark:hover:bg-rose-950/10 text-xs font-semibold transition-all duration-200 cursor-pointer"
          title="Log out of AI Harness"
        >
          <LogOut size={14} /> Log Out
        </button>
      </div>
    </div>
  );
}
