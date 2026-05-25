import React from 'react';
import { MessageSquare, Folder, Box, Activity, BarChart2, History, Settings, Trash2, Hexagon, Plus } from 'lucide-react';

export default function Sidebar({ activeSession, onNewSession, onClearChat }) {
  const navItems = [
    { icon: MessageSquare, label: 'Chat', active: true },
    { icon: Folder, label: 'Projects' },
    { icon: Box, label: 'Models' },
    { icon: Activity, label: 'Simulations' },
    { icon: BarChart2, label: 'Results' },
    { icon: History, label: 'History' },
    { icon: Settings, label: 'Settings' },
  ];

  return (
    <div className="flex flex-col h-full bg-[#0b0c10] p-4">
      <div className="flex items-center gap-3 mb-8 px-2">
        <div className="bg-transparent border border-purple-500/30 p-1.5 rounded-lg">
          <Hexagon size={24} className="text-purple-500 fill-purple-500/20" />
        </div>
        <div>
          <h1 className="text-white font-bold text-lg leading-tight">AI Harness</h1>
          <p className="text-[10px] text-gray-500">Industrial Simulation Copilot</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1">
        {navItems.map((item, idx) => (
          <button 
            key={idx}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-colors ${
              item.active 
                ? 'bg-[#1a1d27] text-white border border-[#1f2937]' 
                : 'text-gray-400 hover:bg-[#1a1d27]/50 hover:text-white'
            }`}
          >
            <item.icon size={18} className={item.active ? 'text-purple-400' : ''} />
            {item.label}
          </button>
        ))}
      </nav>

      <div className="mt-auto">
        <div className="bg-[#13151a] rounded-xl p-4 border border-[#1f2937] mb-4">
          <div className="flex items-center gap-2 mb-3">
            <span className={`w-2 h-2 rounded-full ${activeSession ? 'bg-green-500' : 'bg-gray-600'}`}></span>
            <span className="text-xs font-semibold text-white">Active Session</span>
          </div>
          <div className="space-y-1">
             <p className="text-[10px] text-gray-500">Session ID</p>
             <p className="text-xs font-mono text-gray-300 truncate">{activeSession || "None"}</p>
          </div>
        </div>
        
        <div className="flex gap-2">
          <button 
            onClick={onClearChat}
            disabled={!activeSession}
            className="flex items-center justify-center gap-2 flex-1 py-3 border border-red-900/50 text-red-500 rounded-xl hover:bg-red-900/20 text-sm transition-colors disabled:opacity-50"
          >
            <Trash2 size={16} /> Clear
          </button>
          <button 
            onClick={onNewSession}
            className="flex items-center justify-center gap-2 flex-1 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 text-sm transition-colors"
          >
            <Plus size={16} /> New
          </button>
        </div>
      </div>
    </div>
  );
}