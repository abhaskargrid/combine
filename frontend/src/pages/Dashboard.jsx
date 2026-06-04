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
  const [showResults, setShowResults] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(256);
  const [chatWidth, setChatWidth] = useState(420);
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);
  const [isResizingChat, setIsResizingChat] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (isResizingSidebar) {
        const newWidth = e.clientX;
        const clampedWidth = Math.max(180, Math.min(450, newWidth));
        setSidebarWidth(clampedWidth);
      } else if (isResizingChat) {
        const newChatWidth = e.clientX - (showSidebar ? sidebarWidth : 0);
        const maxChatWidth = Math.max(300, window.innerWidth - (showSidebar ? sidebarWidth : 0) - 350);
        const clampedChatWidth = Math.max(300, Math.min(maxChatWidth, Math.min(800, newChatWidth)));
        setChatWidth(clampedChatWidth);
      }
    };

    const handleMouseUp = () => {
      setIsResizingSidebar(false);
      setIsResizingChat(false);
    };

    if (isResizingSidebar || isResizingChat) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizingSidebar, isResizingChat, sidebarWidth, showSidebar]);

  useEffect(() => {
    if (isResizingSidebar || isResizingChat) {
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'col-resize';
    } else {
      document.body.style.userSelect = 'auto';
      document.body.style.cursor = 'auto';
    }
    return () => {
      document.body.style.userSelect = 'auto';
      document.body.style.cursor = 'auto';
    };
  }, [isResizingSidebar, isResizingChat]);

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

  const transitionClass = (isResizingSidebar || isResizingChat) ? '' : 'transition-all duration-500 ease-in-out';

  return (
    <div className="flex h-screen w-full overflow-hidden bg-white text-gray-800 dark:bg-[#0b0c10] font-sans dark:text-gray-200 transition-colors duration-300">
      <div
        className={`z-10 flex-shrink-0 overflow-hidden bg-gray-50 dark:bg-[#0b0c10] ${transitionClass}`}
        style={{ width: showSidebar ? sidebarWidth : 0 }}
      >
        <Sidebar
          activeSession={activeSession}
          onNewSession={handleNewSession}
          onClearChat={handleClearChat}
          sessions={sessions}
          onSelectSession={setActiveSession}
        />
      </div>

      {/* Sidebar Resizer Divider */}
      {showSidebar && (
        <div
          onMouseDown={(e) => {
            e.preventDefault();
            setIsResizingSidebar(true);
          }}
          onDoubleClick={() => setSidebarWidth(256)}
          className={`z-20 w-[1px] cursor-col-resize transition-colors duration-200 relative flex-shrink-0 ${
            isResizingSidebar ? 'bg-purple-500' : 'bg-gray-200 hover:bg-purple-500 dark:bg-[#1f2937] dark:hover:bg-purple-500'
          }`}
          title="Drag to resize, double-click to reset"
        >
          <div className="absolute inset-y-0 -left-2 -right-2 cursor-col-resize" />
        </div>
      )}

      <div
        className={`z-10 flex-shrink-0 bg-white dark:bg-[#13151a] overflow-hidden ${transitionClass}`}
        style={{
          width: showResults ? `${chatWidth}px` : (showSidebar ? `calc(100% - ${sidebarWidth}px)` : '100%'),
        }}
      >
        <ChatAssistant
          activeSession={activeSession}
          messages={messages}
          isTyping={isTyping}
          onSendMessage={handleSendMessage}
          error={error}
          showResults={showResults}
          onToggleResults={() => setShowResults(!showResults)}
          showSidebar={showSidebar}
          onToggleSidebar={() => setShowSidebar(!showSidebar)}
        />
      </div>

      {/* Chat / Results Divider */}
      {showResults && (
        <div
          onMouseDown={(e) => {
            e.preventDefault();
            setIsResizingChat(true);
          }}
          onDoubleClick={() => setChatWidth(420)}
          className={`z-20 w-[1px] cursor-col-resize transition-colors duration-200 relative flex-shrink-0 ${
            isResizingChat ? 'bg-purple-500' : 'bg-gray-200 hover:bg-purple-500 dark:bg-[#1f2937] dark:hover:bg-purple-500'
          }`}
          title="Drag to resize, double-click to reset"
        >
          <div className="absolute inset-y-0 -left-2 -right-2 cursor-col-resize" />
        </div>
      )}

      <div
        className={`overflow-hidden bg-white dark:bg-[#0b0c10] ${transitionClass}`}
        style={{
          width: showResults ? (showSidebar ? `calc(100% - ${sidebarWidth}px - ${chatWidth}px)` : `calc(100% - ${chatWidth}px)`) : '0px',
          opacity: showResults ? 1 : 0,
          pointerEvents: showResults ? 'auto' : 'none',
        }}
      >
        <div className="h-full min-w-[750px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-transparent">
          <ResultsPanel
            data={simulationData}
            activeSession={activeSession}
            messages={messages}
            simtalkCode={simtalkCode}
          />
        </div>
      </div>
    </div>
  );
}
