import React, { useEffect, useState } from 'react';
import ChatAssistant from '../components/ChatAssistant';
import ResultsPanel from '../components/ResultsPanel';
import Sidebar from '../components/Sidebar';
import { sessionApi } from '../api/sessionApi';
import { useResizableLayout } from '../hooks/useResizableLayout';

export default function Dashboard({ user, onLogout }) {
  const [activeSession, setActiveSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [simulationData, setSimulationData] = useState(null);
  const [simtalkCode, setSimtalkCode] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(true);
  const [error, setError] = useState('');
  const [showResults, setShowResults] = useState(true);
  const [showSidebar, setShowSidebar] = useState(true);

  const {
    sidebarWidth,
    setSidebarWidth,
    chatWidth,
    setChatWidth,
    isResizingSidebar,
    setIsResizingSidebar,
    isResizingChat,
    setIsResizingChat,
    isResizing,
  } = useResizableLayout(showSidebar);

  useEffect(() => {
    if (!user?.id) return;

    const loadSessions = async () => {
      try {
        setIsLoadingSessions(true);
        const data = await sessionApi.getUserSessions();
        setSessions(data);
        setActiveSession((current) => current || data[0]?.id || null);
        setError('');
      } catch (err) {
        setSessions([]);
        setError(err.message);
      } finally {
        setIsLoadingSessions(false);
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

    if (activeSession === 'new') {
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

  const handleNewSession = () => {
    if (activeSession === 'new') return;
    const tempSession = { id: 'new', created_at: new Date().toISOString(), project_name: 'Enter your project name' };
    setSessions((prev) => [tempSession, ...prev.filter(s => s.id !== 'new')]);
    setActiveSession('new');
    setMessages([]);
    setSimulationData(null);
    setSimtalkCode('');
    setError('');
  };

  const handleClearChat = async () => {
    if (!activeSession) return;

    if (activeSession === 'new') {
      setSessions((prev) => prev.filter(s => s.id !== 'new'));
      const activeRest = sessions.find(s => s.id !== 'new');
      setActiveSession(activeRest ? activeRest.id : null);
      setMessages([]);
      setSimulationData(null);
      setSimtalkCode('');
      return;
    }

    try {
      await sessionApi.deleteSession(activeSession);
      setMessages([]);
      setSimulationData(null);
      setSimtalkCode('');
      setError('');

      const data = await sessionApi.getUserSessions();
      setSessions(data);
      setActiveSession(data[0]?.id || null);
    } catch (err) {
      console.error('Failed to delete session', err);
      setError(err.message);
    }
  };

  const handleSelectSession = (id) => {
    if (id !== 'new') {
      setSessions((prev) => prev.filter(s => s.id !== 'new'));
    }
    setActiveSession(id);
  };

  const handleUpdateProjectName = async (sessionId, newName) => {
    if (sessionId === 'new') {
      setSessions((prev) =>
        prev.map((s) => (s.id === 'new' ? { ...s, project_name: newName } : s))
      );
      return;
    }

    try {
      await sessionApi.updateSession(sessionId, newName);
      setSessions((prev) =>
        prev.map((s) => (s.id === sessionId ? { ...s, project_name: newName } : s))
      );
    } catch (err) {
      console.error('Failed to update project name', err);
      setError(err.message);
    }
  };

  const handleSendMessage = async (text, agent) => {
    if (!activeSession || !text.trim()) return;

    let targetSessionId = activeSession;
    const isNewSession = activeSession === 'new';

    // Remember custom name if any
    const newSessionObj = sessions.find(s => s.id === 'new');
    const customProjectName = newSessionObj?.project_name;

    const userMsg = { sender: 'user', text: agent ? `[${agent}] ${text}` : text };
    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);
    setError('');

    try {
      if (isNewSession) {
        const newSession = await sessionApi.createSession();
        targetSessionId = newSession.id;
        if (customProjectName && customProjectName !== 'Enter your project name') {
          await sessionApi.updateSession(targetSessionId, customProjectName);
        }
      }

      const response = await sessionApi.sendMessage(targetSessionId, text, agent);
      setMessages(response.session?.messages || []);
      setSimulationData(response.simulation_data || null);
      setSimtalkCode(response.simtalk_code || '');

      if (isNewSession) {
        setActiveSession(targetSessionId);
        const data = await sessionApi.getUserSessions();
        setSessions(data);
      }
    } catch (err) {
      console.error('Failed to send message', err);
      setMessages((prev) => prev.slice(0, -1));
      setError(err.message);
    } finally {
      setIsTyping(false);
    }
  };

  const activeSessionIndex = sessions.findIndex((s) => s.id === activeSession);
  const activeSessionLabel = activeSessionIndex !== -1 ? `Session ${sessions.length - activeSessionIndex}` : 'None';
  const activeSessionObj = sessions.find((s) => s.id === activeSession) || null;

  const transitionClass = isResizing ? '' : 'transition-all duration-500 ease-in-out';

  return (
    <div className="relative flex h-screen w-full overflow-hidden bg-white text-gray-800 dark:bg-[#090d16] font-sans dark:text-gray-200 transition-colors duration-300 grid-pattern dark:dark-grid-pattern">
      {/* Background ambient decorative blurs */}
      <div className="absolute top-[-10%] left-[-10%] w-[450px] h-[450px] bg-sky-500/10 rounded-full blur-[120px] pointer-events-none dark:bg-sky-500/5"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[140px] pointer-events-none dark:bg-blue-600/5"></div>

      <div
        className={`z-10 flex-shrink-0 overflow-hidden bg-gray-50/50 backdrop-blur-xl dark:bg-[#0b0c10]/40 ${transitionClass}`}
        style={{ width: showSidebar ? sidebarWidth : 0 }}
      >
        <Sidebar
          activeSession={activeSession}
          activeSessionLabel={activeSessionLabel}
          onNewSession={handleNewSession}
          onClearChat={handleClearChat}
          sessions={sessions}
          isLoadingSessions={isLoadingSessions}
          onSelectSession={handleSelectSession}
          onLogout={onLogout}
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
          className={`z-20 w-[1.5px] cursor-col-resize transition-all duration-200 relative flex-shrink-0 ${isResizingSidebar ? 'bg-sky-500 shadow-[0_0_12px_rgba(14,165,233,0.8)]' : 'bg-slate-200/50 hover:bg-sky-400 dark:bg-gray-800/40 dark:hover:bg-sky-500'
            }`}
          title="Drag to resize, double-click to reset"
        >
          <div className="absolute inset-y-0 -left-2 -right-2 cursor-col-resize" />
        </div>
      )}

      <div
        className={`z-10 flex-shrink-0 bg-white/60 dark:bg-[#13151a]/40 backdrop-blur-xl overflow-hidden h-full ${transitionClass}`}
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
          className={`z-20 w-[1.5px] cursor-col-resize transition-all duration-200 relative flex-shrink-0 ${isResizingChat ? 'bg-sky-500 shadow-[0_0_12px_rgba(14,165,233,0.8)]' : 'bg-slate-200/50 hover:bg-sky-400 dark:bg-gray-800/40 dark:hover:bg-sky-500'
            }`}
          title="Drag to resize, double-click to reset"
        >
          <div className="absolute inset-y-0 -left-2 -right-2 cursor-col-resize" />
        </div>
      )}

      <div
        className={`overflow-hidden bg-gray-50/40 dark:bg-[#0b0c10]/30 backdrop-blur-xl h-full ${transitionClass}`}
        style={{
          width: showResults ? (showSidebar ? `calc(100% - ${sidebarWidth}px - ${chatWidth}px)` : `calc(100% - ${chatWidth}px)`) : '0px',
          opacity: showResults ? 1 : 0,
          pointerEvents: showResults ? 'auto' : 'none',
        }}
      >
        <div className="h-full min-w-0 w-full overflow-y-auto scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-transparent">
          <ResultsPanel
            data={simulationData}
            activeSession={activeSession}
            activeSessionObj={activeSessionObj}
            activeSessionLabel={activeSessionLabel}
            messages={messages}
            simtalkCode={simtalkCode}
            onUpdateProjectName={handleUpdateProjectName}
          />
        </div>
      </div>
    </div>
  );
}
