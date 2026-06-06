import React from 'react';
import { MessageSquare, Folder, Box, Activity, BarChart2, History, Settings, Trash2, Hexagon, Plus } from 'lucide-react';

export default function Sidebar({ activeSession, onNewSession, onClearChat, onSelectSession, sessions = [] }) {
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
    <div className="flex flex-col h-full bg-gray-50 border-r border-gray-200 dark:bg-[#0b0c10] dark:border-none p-4 transition-colors duration-300">
      <div className="flex items-center gap-3 mb-8 px-2">
        <div className="bg-sky-50 border border-sky-200 dark:bg-transparent dark:border-sky-500/30 p-1.5 rounded-lg">
          <Hexagon size={24} className="text-sky-500 fill-sky-500/20 animate-spin-slow" />
        </div>
        <div>
          <h1 className="text-gray-900 dark:text-white font-bold text-lg leading-tight">AI Harness</h1>
          <p className="text-[10px] text-gray-500 dark:text-gray-400">Industrial Simulation Copilot</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1">
        {navItems.map((item, idx) => (
          <button
            key={idx}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-all duration-200 ${
              item.active
                ? 'bg-white text-gray-900 border border-gray-200 dark:bg-[#1a1d27] dark:text-white dark:border-[#1f2937] shadow-sm dark:shadow-none'
                : 'text-gray-500 hover:bg-gray-200/50 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-[#1a1d27]/50 dark:hover:text-white'
            }`}
          >
            <item.icon size={18} className={item.active ? 'text-sky-500 dark:text-sky-400' : ''} />
            {item.label}
          </button>
        ))}
      </nav>

      <div className="mb-4 rounded-xl border border-gray-200 bg-white dark:border-[#1f2937] dark:bg-[#13151a] p-3 transition-colors duration-300 shadow-sm dark:shadow-none">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500 dark:text-gray-400">Sessions</span>
          <span className="text-[10px] text-gray-400 dark:text-gray-500">{sessions.length}</span>
        </div>
        <div className="max-h-44 space-y-2 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-transparent">
          {sessions.length === 0 && (
            <p className="rounded-lg border border-dashed border-gray-200 dark:border-[#1f2937] px-3 py-4 text-xs text-gray-400 dark:text-gray-500">
              No saved sessions yet. Create one to start storing chat history.
            </p>
          )}
          {sessions.map((session, index) => {
            const isActive = session.id === activeSession;
            return (
              <button
                key={session.id}
                onClick={() => onSelectSession?.(session.id)}
                className={`w-full rounded-xl border px-3 py-3 text-left transition-all duration-200 ${
                  isActive
                    ? 'border-sky-500/30 bg-sky-50 text-sky-700 dark:border-sky-500/40 dark:bg-sky-500/10 dark:text-white'
                    : 'border-gray-100 bg-gray-50/50 text-gray-600 hover:border-gray-300 hover:text-gray-900 dark:border-[#1f2937] dark:bg-[#0f1117] dark:text-gray-300 dark:hover:border-[#374151] dark:hover:text-white'
                }`}
              >
                <div className={`text-xs font-medium ${isActive ? 'text-sky-700 dark:text-white' : 'text-gray-700 dark:text-gray-300'}`}>Session {sessions.length - index}</div>
                <div className="mt-1 truncate font-mono text-[10px] text-gray-400 dark:text-gray-500">{session.id}</div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-auto">
        <div className="bg-white rounded-xl p-4 border border-gray-200 dark:bg-[#13151a] dark:border-[#1f2937] mb-4 transition-colors duration-300 shadow-sm dark:shadow-none">
          <div className="flex items-center gap-2 mb-3">
            <span className={`w-2 h-2 rounded-full ${activeSession ? 'bg-green-500' : 'bg-gray-400 dark:bg-gray-600'}`}></span>
            <span className="text-xs font-semibold text-gray-800 dark:text-white">Active Session</span>
          </div>
          <div className="space-y-1">
             <p className="text-[10px] text-gray-400 dark:text-gray-500">Session ID</p>
             <p className="text-xs font-mono text-gray-700 dark:text-gray-300 truncate">{activeSession || "None"}</p>
          </div>
        </div>
        
        <div className="flex gap-2">
          <button 
            onClick={onClearChat}
            disabled={!activeSession}
            className="flex items-center justify-center gap-2 flex-1 py-3 border border-red-200 text-red-600 rounded-xl hover:bg-red-50 dark:border-red-900/50 dark:text-red-500 dark:hover:bg-red-900/20 text-sm transition-all duration-200 disabled:opacity-50 disabled:hover:bg-transparent"
          >
            <Trash2 size={16} /> Clear
          </button>
          <button 
            onClick={onNewSession}
            className="flex items-center justify-center gap-2 flex-1 py-3 bg-sky-600 text-white rounded-xl hover:bg-sky-700 text-sm transition-colors shadow-lg shadow-sky-600/15"
          >
            <Plus size={16} /> New
          </button>
        </div>
      </div>
    </div>
  );
}
