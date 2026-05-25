import React from 'react';
import { Send, Bot, User, RefreshCw, Maximize2 } from 'lucide-react';

export default function ChatAssistant() {
  const suggestions = ["Build a model", "Optimize throughput", "Find bottlenecks", "Explain results"];

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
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

      {/* Chat History */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {/* User Message */}
        <div className="flex flex-col gap-1">
          <div className="flex justify-between items-center px-1">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-purple-900/50 flex items-center justify-center text-purple-400">
                <User size={12} />
              </div>
              <span className="text-xs text-white font-medium">You</span>
            </div>
            <span className="text-[10px] text-gray-500">10:30 AM</span>
          </div>
          <div className="ml-8 text-sm text-gray-300">
            Build a 5 station assembly line with automatic conveyors and 2 AGVs for part transport.
          </div>
        </div>

        {/* AI Message */}
        <div className="flex flex-col gap-1">
          <div className="flex justify-between items-center px-1">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-purple-600 flex items-center justify-center text-white">
                <Bot size={12} />
              </div>
              <span className="text-xs text-purple-400 font-medium">AI Harness</span>
            </div>
            <span className="text-[10px] text-gray-500">10:30 AM</span>
          </div>
          <div className="ml-8 text-sm text-gray-300 space-y-2">
            <p>Sure! I will create a 5 station assembly line with automatic conveyors and 2 AGVs. Here is the plan I'll follow:</p>
            <ol className="list-decimal list-inside space-y-1 text-gray-400">
              <li>Define system layout</li>
              <li>Create stations and conveyors</li>
              <li>Configure AGVs for transport</li>
              <li>Run simulation</li>
              <li>Analyze results</li>
            </ol>
            <p>Would you like me to proceed?</p>
          </div>
        </div>
      </div>

      {/* Input Area */}
      <div className="p-5 pt-0">
        <div className="relative mb-3 flex items-center">
          <input 
            type="text" 
            placeholder="Type your message here..."
            className="w-full bg-[#1a1d27] text-white border border-[#1f2937] rounded-xl pl-4 pr-14 py-3.5 text-sm focus:outline-none focus:border-purple-500"
          />
          <button className="absolute right-2 bg-purple-600 p-2 rounded-lg text-white hover:bg-purple-700">
            <Send size={16} />
          </button>
        </div>
        
        {/* Chips */}
        <div className="flex gap-2 overflow-x-auto hide-scrollbar">
          {suggestions.map((text, i) => (
            <button key={i} className="whitespace-nowrap text-xs bg-transparent border border-[#1f2937] text-gray-400 px-3 py-1.5 rounded-lg hover:text-white hover:border-gray-500">
              {text}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}