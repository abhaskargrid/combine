import React, { useEffect, useRef, useState } from 'react';
import { Send, Bot, User, RefreshCw, Activity, PanelLeftClose, PanelLeftOpen, Sun, Moon } from 'lucide-react';
import { getSuggestionTone } from '../constants/autosuggestions';
import { useAutosuggestions } from '../hooks/useAutosuggestions';
import { useTheme } from '../context/ThemeContext';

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
  const [isSuggestionOpen, setIsSuggestionOpen] = useState(false);
  const [highlightedSuggestionIndex, setHighlightedSuggestionIndex] = useState(0);
  const { suggestions, hasSuggestions } = useAutosuggestions(input);
  const { theme, toggleTheme } = useTheme();
  const messagesEndRef = useRef(null);

  // Scroll to bottom whenever messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    setHighlightedSuggestionIndex(0);
    setIsSuggestionOpen(Boolean(input.trim()));
  }, [input]);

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
    onSendMessage(input);
    setInput('');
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
      setHighlightedSuggestionIndex((c) => (c - 1 + suggestions.length) % suggestions.length);
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      acceptSuggestion(suggestions[highlightedSuggestionIndex] ?? suggestions[0]);
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      setIsSuggestionOpen(false);
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      acceptSuggestion(suggestions[highlightedSuggestionIndex] ?? suggestions[0]);
    }
  };

  /**
   * Adaptive layout strategy (mirrors ChatGPT approach):
   *   - Fully expanded (no panels)  → max-width centered column, large auto side margins
   *   - One panel open              → medium fixed padding
   *   - Both panels open            → minimal padding, use every pixel
   */
  const bothOpen = showResults && showSidebar;
  const noneOpen = !showResults && !showSidebar;
  // Adaptive side gutter: explicit padding so it always visually renders correctly
  const contentClass = noneOpen
    ? 'px-20 sm:px-28 lg:px-36'   // fully expanded → very wide gutters (~5x)
    : bothOpen
      ? 'px-3'                    // both panels open → minimal, use every pixel
      : 'px-6 sm:px-10';          // one panel open → comfortable medium

  return (
    <div className="flex flex-col h-full bg-white dark:bg-[#13151a] transition-colors duration-300">

      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-[#1f2937] flex-shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleSidebar}
            className="p-1.5 rounded-lg border border-gray-200 bg-gray-50 text-gray-500 hover:text-gray-900 dark:border-[#1f2937] dark:bg-[#1a1d27] dark:text-gray-400 dark:hover:text-white transition-colors duration-200 cursor-pointer"
            title={showSidebar ? 'Hide Sidebar' : 'Show Sidebar'}
          >
            {showSidebar ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
          </button>
          <div className="bg-gray-50 p-2 rounded-lg border border-gray-200 dark:bg-[#1a1d27] dark:border-[#1f2937]">
            <Bot size={20} className="text-sky-500" />
          </div>
          <div>
            <h2 className="text-gray-900 dark:text-white font-semibold text-sm">AI Chat Assistant</h2>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">Your AI copilot for industrial simulation</p>
          </div>
        </div>

        <div className="flex gap-3 items-center text-gray-500 dark:text-gray-400">
          <button
            onClick={toggleTheme}
            className="p-1.5 hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer"
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button className="p-1.5 hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer" title="Refresh session">
            <RefreshCw size={14} />
          </button>
          <button
            onClick={onToggleResults}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all duration-200 cursor-pointer ${
              showResults
                ? 'bg-sky-600/10 border-sky-500/20 text-sky-600 dark:text-sky-400 hover:bg-sky-600/20'
                : 'bg-sky-600 border-sky-500 text-white shadow-lg shadow-sky-600/20 hover:bg-sky-700 hover:border-sky-600'
            }`}
            title={showResults ? 'Hide Results Panel' : 'Show Results Panel'}
          >
            {showResults ? (
              <span>Hide Results</span>
            ) : (
              <>
                <Activity size={12} className="animate-pulse" />
                <span>Show Results</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── Messages area ──────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto py-6 bg-gray-50/30 dark:bg-transparent">
        <div className={`space-y-4 ${contentClass} transition-all duration-300`}>

        {/* Empty state */}
        {!activeSession && (
          <div className="h-full flex items-center justify-center text-gray-400 dark:text-gray-500 text-sm text-center">
            Click &ldquo;New&rdquo; in the sidebar to start a session.
          </div>
        )}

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
                  className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${
                    isUser
                      ? 'bg-sky-600 text-white'
                      : 'bg-gray-200 dark:bg-[#1f2937] text-gray-500 dark:text-gray-400'
                  }`}
                >
                  {isUser ? <User size={11} /> : <Bot size={11} />}
                </div>
                <span className={`text-[11px] font-semibold ${isUser ? 'text-sky-600 dark:text-sky-400' : 'text-gray-500 dark:text-gray-400'}`}>
                  {isUser ? 'You' : 'AI Harness'}
                </span>
              </div>

              {/* Bubble */}
              <div
                className={`max-w-[82%] text-sm leading-relaxed rounded-2xl px-4 py-3 transition-all duration-200 ${
                  isUser
                    ? 'bg-sky-500/15 dark:bg-sky-500/20 border border-sky-400/30 dark:border-sky-500/30 text-sky-900 dark:text-sky-100 rounded-tr-sm shadow-sm shadow-sky-500/10'
                    : 'bg-white dark:bg-[#1a1d27] text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-[#1f2937] rounded-tl-sm shadow-sm'
                }`}
              >
                {msg.text}
              </div>
            </div>
          );
        })}

        {/* Typing indicator — left aligned like AI */}
        {isTyping && (
          <div className="flex flex-col items-start gap-1">
            <div className="flex items-center gap-1.5">
              <div className="w-5 h-5 rounded-full flex items-center justify-center bg-gray-200 dark:bg-[#1f2937] text-gray-500 dark:text-gray-400">
                <Bot size={11} />
              </div>
              <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">AI Harness</span>
            </div>
            <div className="bg-white dark:bg-[#1a1d27] border border-gray-200 dark:border-[#1f2937] rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
              <span className="flex gap-1 items-center">
                {[0, 1, 2].map((dot) => (
                  <span
                    key={dot}
                    className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-bounce"
                    style={{ animationDelay: `${dot * 150}ms` }}
                  />
                ))}
              </span>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-600 dark:text-rose-300">
            {error}
          </div>
        )}

          {/* Scroll anchor */}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* ── Input area ─────────────────────────────────────────── */}
      <div className="pt-3 pb-5 bg-white dark:bg-[#13151a] flex-shrink-0">
        <div className={`${contentClass} transition-all duration-300`}>
        <div className="relative flex items-center">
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
            placeholder="Type a message or start with an action like add, connect, analyze…"
            className="w-full bg-gray-50 text-gray-900 border border-gray-200 rounded-2xl pl-4 pr-14 py-3.5 text-sm focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/10 focus:bg-white dark:bg-[#1a1d27] dark:text-white dark:border-[#1f2937] dark:focus:bg-transparent disabled:opacity-50 transition-all duration-200"
          />
          <button
            onClick={handleSend}
            disabled={!activeSession || isTyping || !input.trim()}
            className="absolute right-2 bg-sky-600 p-2 rounded-xl text-white hover:bg-sky-700 disabled:opacity-40 transition-all duration-200 shadow-md shadow-sky-600/15 cursor-pointer active:scale-95"
          >
            <Send size={16} />
          </button>

          {/* Autocomplete dropdown */}
          {isSuggestionOpen && hasSuggestions && (
            <div className="absolute bottom-full left-0 right-0 z-20 mb-2 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-[#2a3142] dark:bg-[#0f1117] dark:shadow-black/40">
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
                      className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition ${
                        highlightedSuggestionIndex === i
                          ? 'bg-sky-500/15 text-gray-900 dark:text-white'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 dark:hover:text-white'
                      } disabled:opacity-50 cursor-pointer`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full flex-shrink-0 ${
                          tone === 'domain'
                            ? 'bg-blue-400'
                            : tone === 'action'
                              ? 'bg-emerald-400'
                              : 'bg-sky-400'
                        }`}
                      />
                      <span className="min-w-0 flex-1 truncate font-medium">{text}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}
