import React, { useState, useEffect } from 'react';
import Sidebar from '../components/sidebar';
import ChatAssistant from '../components/ChatAssistant';
import ResultsPanel from '../components/ResultsPanel';
import { api } from '../api/client';

export default function Dashboard() {
  const [activeSession, setActiveSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [simulationData, setSimulationData] = useState(null);
  const [isTyping, setIsTyping] = useState(false);

  // Auto-fetch session history when activeSession changes
  useEffect(() => {
    if (!activeSession) {
      setMessages([]);
      return;
    }
    
    const loadSessionHistory = async () => {
      try {
        const session = await api.getSession(activeSession);
        if (session.messages) setMessages(session.messages);
      } catch (err) {
        console.error("Could not load session history", err);
      }
    };
    loadSessionHistory();
  }, [activeSession]);

  const handleNewSession = async () => {
    try {
      const newSession = await api.createSession();
      setActiveSession(newSession.id);
      setMessages([]);
      setSimulationData(null);
    } catch (err) {
      console.error("Failed to start session", err);
    }
  };

  const handleClearChat = async () => {
    if (!activeSession) return;
    try {
      await api.deleteSession(activeSession);
      setActiveSession(null);
      setMessages([]);
      setSimulationData(null);
    } catch (err) {
      console.error("Failed to delete session", err);
    }
  };

  const handleSendMessage = async (text) => {
    if (!activeSession || !text.trim()) return;

    // Optimistically update UI with user's message
    const userMsg = { sender: 'user', text };
    setMessages(prev => [...prev, userMsg]);
    setIsTyping(true);

    try {
      const data = await api.sendMessage(activeSession, text);
      
      // Update UI with AI's message and new simulation data
      setMessages(prev => [...prev, { sender: 'ai', text: data.reply }]);
      if (data.simulation_data) {
        setSimulationData(data.simulation_data);
      }
    } catch (err) {
      console.error("Failed to send message", err);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex h-screen w-full bg-[#0b0c10] text-gray-200 overflow-hidden font-sans">
      <div className="w-64 flex-shrink-0 border-r border-[#1f2937] z-10">
        <Sidebar 
          activeSession={activeSession} 
          onNewSession={handleNewSession}
          onClearChat={handleClearChat}
        />
      </div>
      
      <div className="w-[420px] flex-shrink-0 bg-[#13151a] border-r border-[#1f2937] z-10">
        <ChatAssistant 
          activeSession={activeSession}
          messages={messages}
          isTyping={isTyping}
          onSendMessage={handleSendMessage}
        />
      </div>
      
      <div className="flex-1 bg-[#0b0c10] overflow-y-auto">
        <ResultsPanel data={simulationData} />
      </div>
    </div>
  );
}