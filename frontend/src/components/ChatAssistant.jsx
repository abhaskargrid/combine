import React, { useEffect, useMemo, useState } from 'react';
import { Send, Bot, User, RefreshCw, Maximize2 } from 'lucide-react';

const COMMON_ACTION_SUGGESTIONS = [
  'add',
  'create',
  'connect',
  'configure',
  'delete',
  'edit',
  'explain',
  'export',
  'generate',
  'import',
  'insert',
  'inspect',
  'link',
  'monitor',
  'optimize',
  'pause',
  'remove',
  'reset',
  'resume',
  'run',
  'show',
  'start',
  'stop',
  'set',
  'update',
  'analyze',
  'compare',
  'describe',
  'simulate',
];

const COMMON_CHAT_PHRASES = [
  'Build a model',
  'Create a new line',
  'Connect Source to Buffer',
  'Connect Conveyor to Station',
  'Add a Worker',
  'Add a Robot',
  'Add a QueueFile',
  'Set shift calendar',
  'Assign a resource pool',
  'Run the simulation',
  'Explain the results',
  'Show throughput chart',
  'Find bottlenecks',
  'Analyze utilization',
  'Optimize cycle time',
  'Inspect network objects',
  'Compare scenarios',
  'Export the report',
  'Reset the model',
];

const PLANT_SIMULATION_TERMS = [
  'Source',
  'Drain',
  'Buffer',
  'SingleProc',
  'ParallelProc',
  'Assembly',
  'Dismantle',
  'Conveyor',
  'Line',
  'Station',
  'Turntable',
  'Transporter',
  'Track',
  'Worker',
  'Robot',
  'Shift Calendar',
  'Method',
  'Variable',
  'DataTable',
  'QueueFile',
  'CardFile',
  'EventController',
  'Sensor',
  'Frame',
  'Class Library',
  'MU (Moving Unit)',
  'Broker',
  'Interface',
  'Chart',
  'Sankey Diagram',
  'Gantt Chart',
  'Experiment Manager',
  'Optimizer',
  'Bottleneck Analyzer',
  '3D Object',
  'Resource Pool',
  'Workplace',
  'Exit Strategy',
  'Entrance Control',
  'Flow Control',
  'Network Objects',
];

const AUTOSUGGESTIONS = [
  ...COMMON_ACTION_SUGGESTIONS,
  ...COMMON_CHAT_PHRASES,
  ...PLANT_SIMULATION_TERMS,
];

function normalize(value) {
  return value.trim().toLowerCase();
}

function getSuggestionMatches(input) {
  const query = normalize(input);

  if (!query) {
    return COMMON_CHAT_PHRASES.slice(0, 8);
  }

  const lastToken = query.split(/\s+/).pop() || query;

  return AUTOSUGGESTIONS.filter((suggestion) => {
    const normalizedSuggestion = suggestion.toLowerCase();
    const suggestionTokens = normalizedSuggestion.split(/\s+/);

    return (
      normalizedSuggestion.startsWith(query) ||
      normalizedSuggestion.includes(query) ||
      suggestionTokens.some((token) => token.startsWith(lastToken))
    );
  }).slice(0, 8);
}

export default function ChatAssistant({ activeSession, messages, isTyping, onSendMessage, error }) {
  const [input, setInput] = useState('');
  const [isSuggestionOpen, setIsSuggestionOpen] = useState(false);
  const [highlightedSuggestionIndex, setHighlightedSuggestionIndex] = useState(0);
  const suggestions = useMemo(() => getSuggestionMatches(input), [input]);
  const hasSuggestions = suggestions.length > 0;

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
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between p-5 border-b border-[#1f2937]">
        <div className="flex items-center gap-3">
          <div className="bg-[#1a1d27] p-2 rounded-lg border border-[#1f2937]">
            <Bot size={20} className="text-purple-500"/>
          </div>
          <div>
            <h2 className="text-white font-semibold text-sm">AI Chat Assistant</h2>
            <p className="text-[11px] text-gray-500">Your AI copilot for industrial simulation</p>
          </div>
        </div>
        <div className="flex gap-2 text-gray-400">
          <button className="p-1.5 hover:text-white"><RefreshCw size={14} /></button>
          <button className="p-1.5 hover:text-white"><Maximize2 size={14} /></button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {!activeSession && (
          <div className="h-full flex items-center justify-center text-gray-500 text-sm text-center">
            Click "New" in the sidebar to start a session.
          </div>
        )}
        
        {messages.map((msg, i) => (
          <div key={i} className="flex flex-col gap-1">
            <div className="flex items-center gap-2 px-1 mb-1">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center ${msg.sender === 'user' ? 'bg-purple-900/50 text-purple-400' : 'bg-purple-600 text-white'}`}>
                {msg.sender === 'user' ? <User size={12} /> : <Bot size={12} />}
              </div>
              <span className={`text-xs font-medium ${msg.sender === 'user' ? 'text-white' : 'text-purple-400'}`}>
                {msg.sender === 'user' ? 'You' : 'AI Harness'}
              </span>
            </div>
            <div className="ml-8 text-sm text-gray-300">
              {msg.text}
            </div>
          </div>
        ))}
        {isTyping && <div className="ml-8 text-sm text-gray-500 animate-pulse">Running simulation...</div>}
        {error && (
          <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}
      </div>

      <div className="p-5 pt-0">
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
            className="w-full bg-[#1a1d27] text-white border border-[#1f2937] rounded-xl pl-4 pr-14 py-3.5 text-sm focus:outline-none focus:border-purple-500 disabled:opacity-50"
          />
          <button 
            onClick={handleSend}
            disabled={!activeSession || isTyping || !input.trim()}
            className="absolute right-2 bg-purple-600 p-2 rounded-lg text-white hover:bg-purple-700 disabled:opacity-50"
          >
            <Send size={16} />
          </button>
          {isSuggestionOpen && hasSuggestions && (
            <div className="absolute bottom-full left-0 right-0 z-20 mb-2 overflow-hidden rounded-2xl border border-[#2a3142] bg-[#0f1117] shadow-2xl shadow-black/40">
              <div className="max-h-72 overflow-y-auto py-2">
                {suggestions.map((text, i) => (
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
                        ? 'bg-purple-500/15 text-white'
                        : 'text-gray-300 hover:bg-white/5 hover:text-white'
                    } disabled:opacity-50`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        PLANT_SIMULATION_TERMS.includes(text)
                          ? 'bg-blue-400'
                          : COMMON_ACTION_SUGGESTIONS.includes(text.toLowerCase())
                            ? 'bg-emerald-400'
                            : 'bg-purple-400'
                      }`}
                    />
                    <span className="min-w-0 flex-1 truncate font-medium">{text}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
