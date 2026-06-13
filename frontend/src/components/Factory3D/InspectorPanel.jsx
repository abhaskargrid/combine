import React from 'react';
import { X, Cpu, Info, Zap, Clock, Box as BoxIcon, ArrowRightLeft } from 'lucide-react';

export const InspectorPanel = ({
  selectedNode,
  relationships,
  onClose,
}) => {
  if (!selectedNode) return null;

  // Filter connections related to the selected node
  const incoming = relationships.filter((r) => r.to === selectedNode.name);
  const outgoing = relationships.filter((r) => r.from === selectedNode.name);

  // Badge styling
  const badgeColors = 
    selectedNode.label === 'Source' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 
    selectedNode.label === 'Station' ? 'bg-blue-500/10 text-blue-500 border border-blue-500/20' : 
    selectedNode.label === 'Buffer' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' : 
    'bg-rose-500/10 text-rose-500 border border-rose-500/20';

  return (
    <div className="absolute top-4 right-4 z-20 w-80 bg-white/80 dark:bg-[#0b0c10]/80 backdrop-blur-xl border border-slate-200/50 dark:border-gray-800/60 rounded-2xl shadow-2xl p-5 text-gray-900 dark:text-white transition-all duration-300 animate-card-enter">
      {/* Header */}
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-sky-500/10 text-sky-500">
            <Cpu size={18} />
          </div>
          <div>
            <h3 className="font-bold text-sm tracking-wide">Node Inspector</h3>
            <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mt-1.5 ${badgeColors}`}>
              {selectedNode.label}
            </span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-gray-800 transition cursor-pointer"
        >
          <X size={16} />
        </button>
      </div>

      <hr className="border-slate-200/50 dark:border-gray-800/40 mb-4" />

      {/* Specifications */}
      <div className="mb-5">
        <h4 className="text-[10px] font-bold text-slate-400 dark:text-gray-500 uppercase tracking-widest mb-3 flex items-center gap-1.5">
          <Info size={11} /> Specifications
        </h4>
        
        <div className="space-y-3 bg-slate-50/50 dark:bg-slate-950/30 border border-slate-200/30 dark:border-gray-800/30 p-3 rounded-xl">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-500 dark:text-gray-400 font-semibold">Node Name</span>
            <span className="font-bold font-mono">{selectedNode.name}</span>
          </div>

          {selectedNode.label === 'Source' && (
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 dark:text-gray-400 font-semibold flex items-center gap-1">
                <Clock size={12} className="text-emerald-500" /> Inter-arrival Time
              </span>
              <span className="font-bold font-mono text-emerald-500">{selectedNode.inter_arrival_time ?? 30}s</span>
            </div>
          )}

          {selectedNode.label === 'Station' && (
            <>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 dark:text-gray-400 font-semibold flex items-center gap-1">
                  <Clock size={12} className="text-blue-500" /> Cycle Time
                </span>
                <span className="font-bold font-mono text-blue-500">{selectedNode.cycle_time ?? 30}s</span>
              </div>
              {selectedNode.role && (
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500 dark:text-gray-400 font-semibold flex items-center gap-1">
                    <Zap size={12} className="text-blue-500" /> Station Role
                  </span>
                  <span className="font-bold uppercase tracking-wider text-[10px] bg-slate-200/50 dark:bg-gray-800 px-2 py-0.5 rounded-md text-slate-700 dark:text-slate-300">
                    {selectedNode.role}
                  </span>
                </div>
              )}
            </>
          )}

          {selectedNode.label === 'Buffer' && (
            <>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 dark:text-gray-400 font-semibold flex items-center gap-1">
                  <BoxIcon size={12} className="text-amber-500" /> Capacity Limit
                </span>
                <span className="font-bold font-mono text-amber-500">{selectedNode.capacity ?? 10} units</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 dark:text-gray-400 font-semibold flex items-center gap-1">
                  <ArrowRightLeft size={12} className="text-amber-500" /> Strategy
                </span>
                <span className="font-bold font-mono text-amber-500">{selectedNode.strategy ?? 'FIFO'}</span>
              </div>
            </>
          )}
          
          {selectedNode.label === 'Sink' && (
            <div className="flex justify-between items-center text-xs text-rose-500 font-bold">
              <span>Endpoint Dock</span>
              <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 bg-rose-500/10 border border-rose-500/20 rounded-md">
                Active Shipping
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Connectivity Flow */}
      <div>
        <h4 className="text-[10px] font-bold text-slate-400 dark:text-gray-500 uppercase tracking-widest mb-3">
          Connectivity Flow
        </h4>

        <div className="grid grid-cols-2 gap-2 text-xs">
          {/* Inputs */}
          <div className="border border-slate-200/40 dark:border-gray-800/40 p-2.5 rounded-xl bg-slate-50/30 dark:bg-slate-950/20">
            <span className="text-[9px] font-bold text-slate-400 dark:text-gray-500 block uppercase mb-1.5">Inputs</span>
            {incoming.length === 0 ? (
              <span className="text-[10px] text-slate-400 dark:text-gray-600">None (Start)</span>
            ) : (
              <div className="space-y-1 max-h-20 overflow-y-auto pr-0.5 scrollbar-thin">
                {incoming.map((r) => (
                  <span key={r.from} className="block font-mono text-[10px] bg-slate-200/40 dark:bg-gray-800/40 px-1.5 py-0.5 rounded text-slate-650 dark:text-slate-350 truncate" title={r.from}>
                    {r.from}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Outputs */}
          <div className="border border-slate-200/40 dark:border-gray-800/40 p-2.5 rounded-xl bg-slate-50/30 dark:bg-slate-950/20">
            <span className="text-[9px] font-bold text-slate-400 dark:text-gray-500 block uppercase mb-1.5">Outputs</span>
            {outgoing.length === 0 ? (
              <span className="text-[10px] text-slate-400 dark:text-gray-600">None (End)</span>
            ) : (
              <div className="space-y-1 max-h-20 overflow-y-auto pr-0.5 scrollbar-thin">
                {outgoing.map((r) => (
                  <span key={r.to} className="block font-mono text-[10px] bg-slate-200/40 dark:bg-gray-800/40 px-1.5 py-0.5 rounded text-slate-650 dark:text-slate-350 truncate" title={r.to}>
                    {r.to}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
