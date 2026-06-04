import React, { useEffect, useState } from 'react';
import { Send, Bot, User, RefreshCw, Maximize2, Activity, PanelLeftClose, PanelLeftOpen, Sun, Moon } from 'lucide-react';
import { getSuggestionTone } from '../constants/autosuggestions';
import { useAutosuggestions } from '../hooks/useAutosuggestions';
import { useTheme } from '../context/ThemeContext';

export default function ChatAssistant({ activeSession, messages, isTyping, onSendMessage, error, showResults, onToggleResults, showSidebar, onToggleSidebar }) {
  const [input, setInput] = useState('');
  const [isSuggestionOpen, setIsSuggestionOpen] = useState(false);
  const [highlightedSuggestionIndex, setHighlightedSuggestionIndex] = useState(0);
  const { suggestions, hasSuggestions } = useAutosuggestions(input);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    setHighlightedSuggestionIndex(0);
    setIsSuggestionOpen(Boolean(input.trim()));
  }, [input]);

  const acceptSuggestion = (suggestion) => {
    setInput((current) => {
      const trimmed = current.trimEnd();

      if (!trimmed) {
        return suggestion;
      }

      const lastSpaceIndex = trimmed.lastIndexOf(' ');
      if (lastSpaceIndex === -1) {
        return suggestion;
      }

      return `${trimmed.slice(0, lastSpaceIndex + 1)}${suggestion}`;
    });
    setIsSuggestionOpen(false);
  };

  const handleSend = () => {
    onSendMessage(input);
    setInput('');
    setIsSuggestionOpen(false);
  };

  const handleKeyDown = (e) => {
    if (!isSuggestionOpen || !hasSuggestions) {
      if (e.key === 'Enter') {
        handleSend();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedSuggestionIndex((current) => (current + 1) % suggestions.length);
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedSuggestionIndex((current) => (current - 1 + suggestions.length) % suggestions.length);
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

  return (
    <div className="flex flex-col h-full bg-white dark:bg-[#13151a] transition-colors duration-300">
      <div className="flex items-center justify-between p-5 border-b border-gray-200 dark:border-[#1f2937]">
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleSidebar}
            className="p-1.5 rounded-lg border border-gray-200 bg-gray-50 text-gray-500 hover:text-gray-900 dark:border-[#1f2937] dark:bg-[#1a1d27] dark:text-gray-400 dark:hover:text-white transition-colors duration-200"
            title={showSidebar ? "Hide Sidebar" : "Show Sidebar"}
          >
            {showSidebar ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
          </button>
          <div className="bg-gray-50 p-2 rounded-lg border border-gray-200 dark:bg-[#1a1d27] dark:border-[#1f2937]">
            <Bot size={20} className="text-purple-500"/>
          </div>
          <div>
            <h2 className="text-gray-900 dark:text-white font-semibold text-sm">AI Chat Assistant</h2>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">Your AI copilot for industrial simulation</p>
          </div>
        </div>
        <div className="flex gap-3 items-center text-gray-500 dark:text-gray-400">
          <button
            onClick={toggleTheme}
            className="p-1.5 hover:text-gray-900 dark:hover:text-white transition-colors"
            title={theme === 'dark' ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button className="p-1.5 hover:text-gray-900 dark:hover:text-white transition-colors" title="Refresh session">
            <RefreshCw size={14} />
          </button>
          <button
            onClick={onToggleResults}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all duration-200 ${
              showResults
                ? 'bg-purple-600/10 border-purple-500/20 text-purple-600 dark:text-purple-400 hover:bg-purple-600/20'
                : 'bg-purple-600 border-purple-500 text-white shadow-lg shadow-purple-600/20 hover:bg-purple-700 hover:border-purple-600'
            }`}
            title={showResults ? "Hide Results Panel" : "Show Results Panel"}
          >
            {showResults ? (
              <>
                <span>Hide Results</span>
              </>
            ) : (
              <>
                <Activity size={12} className="animate-pulse" />
                <span>Show Results</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6 bg-gray-50/20 dark:bg-transparent">
        {!activeSession && (
          <div className="h-full flex items-center justify-center text-gray-400 dark:text-gray-500 text-sm text-center">
            Click "New" in the sidebar to start a session.
          </div>
        )}
        
        {messages.map((msg, i) => (
          <div key={i} className="flex flex-col gap-1">
            <div className="flex items-center gap-2 px-1 mb-1">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center ${msg.sender === 'user' ? 'bg-purple-100 dark:bg-purple-900/50 text-purple-600 dark:text-purple-400' : 'bg-purple-600 text-white'}`}>
                {msg.sender === 'user' ? <User size={12} /> : <Bot size={12} />}
              </div>
              <span className={`text-xs font-medium ${msg.sender === 'user' ? 'text-gray-900 dark:text-white' : 'text-purple-600 dark:text-purple-400'}`}>
                {msg.sender === 'user' ? 'You' : 'AI Harness'}
              </span>
            </div>
            <div className="ml-8 text-sm text-gray-700 dark:text-gray-300">
              {msg.text}
            </div>
          </div>
        ))}
        {isTyping && <div className="ml-8 text-sm text-gray-400 dark:text-gray-500 animate-pulse">Running simulation...</div>}
        {error && (
          <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-600 dark:text-rose-200">
            {error}
          </div>
        )}
      </div>

      <div className="p-5 pt-0 bg-white dark:bg-[#13151a] transition-colors duration-300">
        <div className="relative mb-3 flex items-center">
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
            placeholder="Type your message or start with an action like add, connect, analyze..."
            className="w-full bg-gray-50 text-gray-900 border border-gray-200 rounded-xl pl-4 pr-14 py-3.5 text-sm focus:outline-none focus:border-purple-500 focus:bg-white dark:bg-[#1a1d27] dark:text-white dark:border-[#1f2937] dark:focus:bg-transparent disabled:opacity-50 transition-colors"
          />
          <button 
            onClick={handleSend}
            disabled={!activeSession || isTyping || !input.trim()}
            className="absolute right-2 bg-purple-600 p-2 rounded-lg text-white hover:bg-purple-700 disabled:opacity-50 transition-colors"
          >
            <Send size={16} />
          </button>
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
                          ? 'bg-purple-500/15 text-gray-900 dark:text-white'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 dark:hover:text-white'
                      } disabled:opacity-50`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          tone === 'domain'
                            ? 'bg-blue-400'
                            : tone === 'action'
                              ? 'bg-emerald-400'
                              : 'bg-purple-400'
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
  );
}
