import React, { useState } from 'react';
import Sidebar from '../components/Sidebar';
import ChatAssistant from '../components/ChatAssistant';
import ResultsPanel from '../components/ResultsPanel';

export default function Dashboard() {
  const [activeSession, setActiveSession] = useState('a1b2c3d4');

  return (
    <div className="flex h-screen w-full bg-[#0b0c10] text-gray-200 overflow-hidden font-sans">
      {/* Column 1: Sidebar (Fixed Width) */}
      <div className="w-64 flex-shrink-0 border-r border-[#1f2937] z-10">
        <Sidebar activeSession={activeSession} />
      </div>
      
      {/* Column 2: Chat Interface (Fixed Width) */}
      <div className="w-[420px] flex-shrink-0 bg-[#13151a] border-r border-[#1f2937] z-10">
        <ChatAssistant activeSession={activeSession} />
      </div>
      
      {/* Column 3: Results Dashboard (Flexible Width) */}
      <div className="flex-1 bg-[#0b0c10] overflow-y-auto">
        <ResultsPanel />
      </div>
    </div>
  );
}