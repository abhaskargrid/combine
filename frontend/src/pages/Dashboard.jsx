import React, { useEffect, useState } from 'react';
import ChatAssistant from '../components/ChatAssistant';
import ResultsPanel from '../components/ResultsPanel';
import Sidebar from '../components/Sidebar';
import { sessionApi } from '../api/sessionApi';

export default function Dashboard({ user }) {
  const [activeSession, setActiveSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [simulationData, setSimulationData] = useState(null);
  const [simtalkCode, setSimtalkCode] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user?.id) return;

    const loadSessions = async () => {
      try {
        const data = await sessionApi.getUserSessions(user.id);
        setSessions(data);
        setActiveSession((current) => current || data[0]?.id || null);
        setError('');
      } catch (err) {
        setSessions([]);
        setError(err.message);
      }
    };

    loadSessions();
  }, [user]);

  useEffect(() => {
    if (!activeSession) {
      setMessages([]);
      setSimtalkCode('');
      return;
    }

    const loadSessionHistory = async () => {
      try {
        const session = await sessionApi.getSession(activeSession);
        setMessages(session.messages || []);
        const latestSimtalkCode = [...(session.messages || [])].reverse().find((message) => message.code)?.code || '';
        setSimtalkCode(latestSimtalkCode);
        setError('');
      } catch (err) {
        setMessages([]);
        setSimtalkCode('');
        setError(err.message);
      }
    };

    loadSessionHistory();
  }, [activeSession]);

  const handleNewSession = async () => {
    try {
      const newSession = await sessionApi.createSession(user.id);
      setActiveSession(newSession.id);
      setMessages([]);
      setSimulationData(null);
      setSimtalkCode('');
      setError('');

      const data = await sessionApi.getUserSessions(user.id);
      setSessions(data);
    } catch (err) {
      console.error('Failed to start session', err);
      setError(err.message);
    }
  };

  const handleClearChat = async () => {
    if (!activeSession) return;

    try {
      await sessionApi.deleteSession(activeSession);
      setMessages([]);
      setSimulationData(null);
      setSimtalkCode('');
      setError('');

      const data = await sessionApi.getUserSessions(user.id);
      setSessions(data);
      setActiveSession(data[0]?.id || null);
    } catch (err) {
      console.error('Failed to delete session', err);
      setError(err.message);
    }
  };

  const handleSendMessage = async (text) => {
    if (!activeSession || !text.trim()) return;

    const userMsg = { sender: 'user', text };
    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);
    setError('');

    try {
      const response = await sessionApi.sendMessage(activeSession, user.id, text);
      setMessages(response.session?.messages || []);
      setSimulationData(response.simulation_data || null);
      setSimtalkCode(response.simtalk_code || response.code || '');
    } catch (err) {
      console.error('Failed to send message', err);
      setMessages((prev) => prev.slice(0, -1));
      setError(err.message);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#0b0c10] font-sans text-gray-200">
      <div className="z-10 w-64 flex-shrink-0 border-r border-[#1f2937]">
        <Sidebar
          activeSession={activeSession}
          onNewSession={handleNewSession}
          onClearChat={handleClearChat}
          sessions={sessions}
          onSelectSession={setActiveSession}
        />
      </div>

      <div className="z-10 w-[420px] flex-shrink-0 border-r border-[#1f2937] bg-[#13151a]">
        <ChatAssistant
          activeSession={activeSession}
          messages={messages}
          isTyping={isTyping}
          onSendMessage={handleSendMessage}
          error={error}
        />
      </div>

      <div className="flex-1 overflow-y-auto bg-[#0b0c10]">
        <ResultsPanel
          data={simulationData}
          activeSession={activeSession}
          messages={messages}
          simtalkCode={simtalkCode}
        />
      </div>
    </div>
  );
}
