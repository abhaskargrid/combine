import React, { useEffect, useRef, useState } from 'react';
import { Send, Cpu, User, RefreshCw, Activity, PanelLeftClose, PanelLeftOpen, Sun, Moon, Plus, Mic, Wrench, Code, Eye, Zap, Bug, BookOpen } from 'lucide-react';
import { getSuggestionTone } from '../constants/autosuggestions';
import { useAutosuggestions } from '../hooks/useAutosuggestions';
import { useTheme } from '../context/ThemeContext';
import ReactMarkdown from 'react-markdown';

const AGENTS = [
  { name: 'Builder Agent', icon: Wrench, color: 'text-blue-500 dark:text-blue-400' },
  { name: 'Coder Agent', icon: Code, color: 'text-emerald-500 dark:text-emerald-400' },
  { name: 'Reviewer Agent', icon: Eye, color: 'text-indigo-500 dark:text-indigo-400' },
  { name: 'Optimizer Agent', icon: Zap, color: 'text-amber-500 dark:text-amber-400' },
  { name: 'Debugger Agent', icon: Bug, color: 'text-rose-500 dark:text-rose-400' },
  { name: 'Explainer Agent', icon: BookOpen, color: 'text-teal-500 dark:text-teal-400' },
];

export default function ChatAssistant({
  activeSession,
  messages,
  isTyping,
  onSendMessage,
  error,
  showResults,
  onToggleResults,
  showSidebar,
  onToggleSidebar,
}) {
  const [input, setInput] = useState('');
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [isSuggestionOpen, setIsSuggestionOpen] = useState(false);
  const [highlightedSuggestionIndex, setHighlightedSuggestionIndex] = useState(-1);
  const [isPlusMenuOpen, setIsPlusMenuOpen] = useState(false);
  const { suggestions, hasSuggestions } = useAutosuggestions(input);
  const { theme, toggleTheme } = useTheme();
  const messagesEndRef = useRef(null);
  const plusMenuRef = useRef(null);

  // Scroll to bottom whenever messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    setHighlightedSuggestionIndex(-1);
    setIsSuggestionOpen(Boolean(input.trim()));
  }, [input]);

  // Click outside to close Plus Menu
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (plusMenuRef.current && !plusMenuRef.current.contains(e.target)) {
        setIsPlusMenuOpen(false);
      }
    };
    if (isPlusMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isPlusMenuOpen]);

  const acceptSuggestion = (suggestion) => {
    setInput((current) => {
      const trimmed = current.trimEnd();
      if (!trimmed) return suggestion;
      const lastSpaceIndex = trimmed.lastIndexOf(' ');
      if (lastSpaceIndex === -1) return suggestion;
      return `${trimmed.slice(0, lastSpaceIndex + 1)}${suggestion}`;
    });
    setIsSuggestionOpen(false);
  };

  const handleSend = () => {
    if (!input.trim()) return;
    onSendMessage(input, selectedAgent ? selectedAgent.name : null);
    setInput('');
    setSelectedAgent(null);
    setIsSuggestionOpen(false);
  };

  const handleKeyDown = (e) => {
    if (!isSuggestionOpen || !hasSuggestions) {
      if (e.key === 'Enter') handleSend();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedSuggestionIndex((c) => (c + 1) % suggestions.length);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedSuggestionIndex((c) => (c <= 0 ? suggestions.length - 1 : c - 1));
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      acceptSuggestion(suggestions[highlightedSuggestionIndex >= 0 ? highlightedSuggestionIndex : 0]);
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      setIsSuggestionOpen(false);
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightedSuggestionIndex >= 0) {
        acceptSuggestion(suggestions[highlightedSuggestionIndex]);
      } else {
        handleSend();
      }
    }
  };


  const bothOpen = showResults && showSidebar;
  const noneOpen = !showResults && !showSidebar;
  // Adaptive side gutter: explicit padding so it always visually renders correctly
  const contentClass = noneOpen
    ? 'px-20 sm:px-28 lg:px-36'   // fully expanded → very wide gutters (~5x)
    : bothOpen
      ? 'px-3'                    // both panels open → minimal, use every pixel
      : 'px-6 sm:px-10';          // one panel open → comfortable medium

  const containerClass = showResults
    ? contentClass
    : 'max-w-3xl mx-auto w-full px-4 sm:px-6 md:px-8';

  const hasMessages = messages && messages.length > 0;

  const renderInputBox = (isCentered = false) => {
    return (
      <div ref={plusMenuRef} className="relative flex items-center w-full">
        {/* Plus icon on the left */}
        <button
          type="button"
          onClick={() => setIsPlusMenuOpen(!isPlusMenuOpen)}
          className={`absolute left-4 text-gray-450 hover:text-sky-500 hover:scale-110 active:scale-95 dark:hover:text-sky-405 cursor-pointer flex items-center justify-center transition-all duration-300 ${isPlusMenuOpen ? 'rotate-45 text-sky-500' : ''
            }`}
          title="Add agent prefix"
        >
          <Plus size={18} />
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => {
            const nextValue = e.target.value;
            setInput(nextValue);
            setIsSuggestionOpen(Boolean(nextValue.trim()));
          }}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsSuggestionOpen(Boolean(input.trim()))}
          onBlur={() => setIsSuggestionOpen(false)}
          disabled={!activeSession || isTyping}
          placeholder={isCentered ? "How can I help you with your simulation?" : (selectedAgent ? `Message ${selectedAgent.name}...` : "Message AI Harness...")}
          className={`w-full bg-slate-50/70 border border-slate-200/50 rounded-full pl-12 py-3.5 text-sm focus:outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 focus:bg-white dark:bg-[#101422]/60 dark:text-white dark:border-gray-800/60 dark:focus:bg-[#101422]/90 backdrop-blur-md disabled:opacity-50 transition-all duration-300 ${selectedAgent ? 'pr-48' : 'pr-16'}`}
        />

        {/* Icons on the right side */}
        <div className="absolute right-2.5 flex items-center gap-1.5">
          {selectedAgent && (
            <button
              type="button"
              onClick={() => setSelectedAgent(null)}
              className={`px-3 py-1.5 flex items-center gap-1.5 rounded-full bg-slate-100/80 dark:bg-sky-950/20 hover:bg-slate-200 dark:hover:bg-sky-950/40 ${selectedAgent.color} cursor-pointer transition-all border border-slate-200/30 dark:border-sky-500/15`}
              title={`Using ${selectedAgent.name}. Click to clear.`}
            >
              <selectedAgent.icon size={14} />
              <span className="text-[10px] font-bold whitespace-nowrap">{selectedAgent.name}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSend}
            disabled={!activeSession || isTyping || !input.trim()}
            className="bg-gradient-to-r from-sky-600 to-blue-600 p-2 rounded-full text-white hover:brightness-110 disabled:opacity-40 transition-all duration-300 shadow-[0_0_12px_rgba(14,165,233,0.35)] shadow-sky-500/10 cursor-pointer active:scale-90 flex items-center justify-center"
          >
            <Send size={13} />
          </button>
        </div>

        {/* Plus menu dropdown */}
        {isPlusMenuOpen && (
          <div className="absolute bottom-full left-0 mb-3 w-56 rounded-2xl border border-slate-200/50 bg-white/90 shadow-2xl dark:border-gray-800/40 dark:bg-[#101422]/90 backdrop-blur-xl z-30 overflow-hidden py-1 animate-tab-slide">
            <div className="px-3.5 py-2 text-[9px] font-bold text-slate-400 dark:text-gray-500 uppercase tracking-widest border-b border-slate-100 dark:border-gray-800/40 mb-1">
              Select Agent
            </div>
            {AGENTS.map((agent) => {
              const AgentIcon = agent.icon;
              return (
                <button
                  key={agent.name}
                  type="button"
                  onClick={() => {
                    setSelectedAgent(agent);
                    setIsPlusMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left text-sm text-slate-700 dark:text-gray-300 hover:bg-slate-100/50 dark:hover:bg-white/5 dark:hover:text-white transition duration-150 cursor-pointer hover:translate-x-0.5"
                >
                  <AgentIcon size={15} className={agent.color} />
                  <span className="font-semibold text-xs">{agent.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Autocomplete dropdown */}
        {isSuggestionOpen && hasSuggestions && (
          <div className="absolute bottom-full left-0 right-0 z-20 mb-2 overflow-hidden rounded-2xl border border-slate-200/50 bg-white/90 shadow-2xl dark:border-gray-800/40 dark:bg-[#101422]/90 backdrop-blur-xl">
            <div className="max-h-72 overflow-y-auto py-2">
              {suggestions.map((text, i) => {
                const tone = getSuggestionTone(text);
                return (
                  <button
                    key={`${text}-${i}`}
                    onMouseEnter={() => setHighlightedSuggestionIndex(i)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      acceptSuggestion(text);
                    }}
                    disabled={!activeSession || isTyping}
                    className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition ${highlightedSuggestionIndex === i
                      ? 'bg-sky-500/15 text-slate-900 dark:text-white'
                      : 'text-slate-700 dark:text-gray-300 hover:bg-slate-100/50 dark:hover:bg-white/5 dark:hover:text-white'
                      } disabled:opacity-50 cursor-pointer`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full flex-shrink-0 ${tone === 'domain'
                        ? 'bg-blue-400'
                        : tone === 'action'
                          ? 'bg-emerald-400'
                          : 'bg-sky-400'
                        }`}
                    />
                    <span className="min-w-0 flex-1 truncate font-semibold text-xs">{text}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-transparent transition-colors duration-300">

      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200/30 dark:border-gray-800/30 bg-white/40 dark:bg-[#101424]/10 backdrop-blur-md flex-shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleSidebar}
            className="p-1.5 rounded-xl border border-slate-200/50 bg-slate-50/70 text-gray-500 hover:text-gray-900 dark:border-gray-800/40 dark:bg-[#1a1d27]/70 dark:text-gray-400 dark:hover:text-white transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer shadow-sm"
            title={showSidebar ? 'Hide Sidebar' : 'Show Sidebar'}
          >
            {showSidebar ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
          </button>
          <div className="bg-slate-55/70 p-2 rounded-xl border border-slate-200/50 dark:bg-[#1a1d27]/70 dark:border-gray-800/40">
            <Cpu size={20} className="text-sky-500" />
          </div>
          <div>
            <h2 className="text-gray-900 dark:text-white font-bold text-sm tracking-wide">AI Chat Assistant</h2>
            <p className="text-[10px] text-gray-500 dark:text-gray-450 uppercase tracking-wider font-semibold">Your AI copilot for industrial simulation</p>
          </div>
        </div>

        <div className="flex gap-3 items-center text-gray-500 dark:text-gray-400">
          <button
            onClick={toggleTheme}
            className="p-1.5 hover:text-gray-900 dark:hover:text-white transition-all hover:scale-105 cursor-pointer"
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button
            onClick={onToggleResults}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer hover:scale-103 active:scale-97 ${showResults
              ? 'bg-sky-600/10 border-sky-500/20 text-sky-600 dark:text-sky-400 hover:bg-sky-600/20'
              : 'bg-sky-600 border-sky-500 text-white shadow-lg shadow-sky-600/20 hover:bg-sky-700 hover:border-sky-600'
              }`}
            title={showResults ? 'Hide Results Panel' : 'Show Results Panel'}
          >
            {showResults ? (
              <span>Hide Results</span>
            ) : (
              <>
                <Activity size={12} />
                <span>Show Results</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── Messages area ──────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto py-6 bg-transparent flex flex-col">
        {!activeSession ? (
          <div className="h-full my-auto flex items-center justify-center text-gray-400 dark:text-gray-500 text-sm text-center font-medium">
            Click &ldquo;New&rdquo; in the sidebar to start a session.
          </div>
        ) : !hasMessages ? (
          <div className="flex-1 flex flex-col justify-center items-center">
            <div className={`${containerClass} flex flex-col items-center justify-center px-4`}>
              <h1 className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-sky-600 via-blue-500 to-cyan-500 dark:from-sky-400 dark:via-blue-400 dark:to-cyan-400 bg-clip-text text-transparent mb-8 text-center tracking-tight uppercase">
                AI copilot for industrial simulation
              </h1>

              <div className="w-full mb-6">
                {renderInputBox(true)}
              </div>

              <div className="flex flex-wrap justify-center gap-3">
                {AGENTS.map((agent) => {
                  const AgentIcon = agent.icon;
                  return (
                    <button
                      key={agent.name}
                      onClick={() => setSelectedAgent(agent)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-full border border-slate-200/50 dark:border-gray-800/40 bg-slate-50/50 hover:bg-slate-100/50 dark:bg-[#1a1d27]/40 dark:hover:bg-[#222634]/60 text-xs transition-all hover:scale-105 active:scale-95 cursor-pointer font-semibold ${
                        selectedAgent?.name === agent.name 
                          ? 'border-sky-500/40 bg-sky-500/10 dark:border-sky-500/30 dark:bg-sky-950/20 text-sky-600 dark:text-sky-400 shadow-sm shadow-sky-500/5' 
                          : 'text-slate-650 dark:text-gray-300'
                      }`}
                    >
                      <AgentIcon size={14} className={agent.color} />
                      <span>{agent.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className={`space-y-4 ${containerClass} transition-all duration-300`}>
            {messages.map((msg, i) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={i}
                  className={`flex flex-col gap-1 ${isUser ? 'items-end' : 'items-start'}`}
                >
                  {/* Sender label */}
                  <div className={`flex items-center gap-1.5 mb-0.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${isUser
                        ? 'bg-sky-600 text-white shadow-sm shadow-sky-500/20'
                        : 'bg-slate-200/80 dark:bg-gray-800 text-slate-550 dark:text-gray-400 border border-slate-300/30 dark:border-gray-750/30'
                        }`}
                    >
                      {isUser ? <User size={11} /> : <Cpu size={11} />}
                    </div>
                    <span className={`text-[11px] font-bold tracking-wide ${isUser ? 'text-sky-600 dark:text-sky-450' : 'text-slate-500 dark:text-gray-400'}`}>
                      {isUser ? 'You' : 'AI Harness'}
                    </span>
                  </div>

                  {/* Bubble */}
                  <div
                    className={`max-w-[82%] text-sm leading-relaxed rounded-2xl px-4 py-3 transition-all duration-200 ${isUser
                      ? 'bg-sky-500/10 dark:bg-sky-500/15 border border-sky-500/20 dark:border-sky-500/30 text-sky-900 dark:text-sky-100 rounded-tr-none shadow-sm shadow-sky-500/5'
                      : 'bg-white/75 dark:bg-[#1a1d27]/70 backdrop-blur border border-slate-200/50 dark:border-gray-850/50 text-gray-850 dark:text-gray-200 rounded-tl-none shadow-sm'
                      }`}
                  >
                    <div className="break-words max-w-none text-sm space-y-2 prose dark:prose-invert">
                      <ReactMarkdown
                        components={{
                          code({ className, children, ...props }) {
                            const match = /language-(\w+)/.exec(className || '');
                            return match ? (
                              <pre className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-3 my-2 text-xs font-mono text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                                <code className={className} {...props}>
                                  {children}
                                </code>
                              </pre>
                            ) : (
                              <code className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 font-mono text-xs text-sky-600 dark:text-sky-450" {...props}>
                                {children}
                              </code>
                            );
                          },
                          table({ children }) {
                            return (
                              <div className="overflow-x-auto my-2 border border-gray-200 dark:border-gray-800 rounded-xl">
                                <table className="w-full text-left text-xs border-collapse">
                                  {children}
                                </table>
                              </div>
                            );
                          },
                          tr({ children }) {
                            return <tr className="border-b border-gray-200 dark:border-gray-800 last:border-none">{children}</tr>;
                          },
                          th({ children }) {
                            return <th className="py-2 px-3 font-semibold text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-900/50">{children}</th>;
                          },
                          td({ children }) {
                            return <td className="py-2 px-3 text-gray-700 dark:text-gray-305">{children}</td>;
                          },
                          ul({ children }) {
                            return <ul className="list-disc pl-4 space-y-1 my-1">{children}</ul>;
                          },
                          ol({ children }) {
                            return <ol className="list-decimal pl-4 space-y-1 my-1">{children}</ol>;
                          },
                          a({ href, children }) {
                            return (
                              <a href={href} target="_blank" rel="noopener noreferrer" className="text-sky-600 dark:text-sky-400 hover:underline">
                                {children}
                              </a>
                            );
                          }
                        }}
                      >
                        {msg.text}
                      </ReactMarkdown>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Typing indicator — left aligned like AI */}
            {isTyping && (
              <div className="flex flex-col items-start gap-1">
                <div className="flex items-center gap-1.5">
                  <div className="w-5 h-5 rounded-full flex items-center justify-center bg-slate-200 dark:bg-gray-800 text-slate-500 dark:text-gray-400 border border-slate-300/30 dark:border-gray-750/30">
                    <Cpu size={11} />
                  </div>
                  <span className="text-[11px] font-bold tracking-wide text-slate-500 dark:text-gray-400">AI Harness</span>
                </div>
                <div className="bg-white/60 dark:bg-[#1a1d27]/65 backdrop-blur border border-slate-200/50 dark:border-gray-850/50 rounded-2xl rounded-tl-none px-4 py-2.5 shadow-sm text-xs text-sky-500 dark:text-sky-400 font-semibold tracking-wide flex items-center gap-1.5">
                  Thinking...
                </div>
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 px-4 py-3.5 text-sm text-rose-600 dark:text-rose-300 shadow-sm">
                {error}
              </div>
            )}

            {/* Scroll anchor */}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* ── Input area ─────────────────────────────────────────── */}
      {activeSession && hasMessages && (
        <div className="pt-4 pb-6 px-5 bg-white/40 dark:bg-[#101424]/10 border-t border-slate-200/30 dark:border-gray-800/30 backdrop-blur-md flex-shrink-0">
          <div className={`${containerClass} transition-all duration-300`}>
            {renderInputBox(false)}
          </div>
        </div>
      )}
    </div>
  );
}
