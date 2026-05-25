import React from 'react';
import { Download, ExternalLink, Activity, Zap, Clock, Box as BoxIcon, TrendingUp, TrendingDown, Sun, HelpCircle,BarChart2 } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const kpis = [
  { label: 'Throughput', value: '850', unit: 'units/hr', trend: '12.5%', up: true, icon: Activity, color: 'text-blue-500' },
  { label: 'Utilization', value: '91.2%', unit: '', trend: '8.3%', up: true, icon: Activity, color: 'text-green-500' },
  { label: 'Avg. Cycle Time', value: '42.6', unit: 'sec', trend: '3.2%', up: false, icon: Clock, color: 'text-orange-500' },
  { label: 'WIP', value: '62', unit: 'units', trend: '5.1%', up: true, icon: BoxIcon, color: 'text-purple-500' },
  { label: 'Energy Usage', value: '12.4', unit: 'kWh', trend: '2.7%', up: true, icon: Zap, color: 'text-yellow-500' },
];

const mockLineData = [{ time: '00:00', v: 0 }, { time: '00:20', v: 500 }, { time: '00:40', v: 600 }, { time: '01:00', v: 800 }, { time: '02:00', v: 750 }];
const mockPieData = [ { name: 'S1', value: 88, color: '#3b82f6' }, { name: 'S2', value: 92, color: '#10b981' }, { name: 'S3', value: 94, color: '#8b5cf6' } ];

export default function ResultsPanel() {
  return (
    <div className="p-6 h-full flex flex-col">
      {/* Top Navbar Area */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-4 text-gray-400">
          <span className="text-sm">Project: <strong className="text-white font-medium">5 Station Assembly Line ▾</strong></span>
        </div>
        <div className="flex items-center gap-3">
          <Sun size={18} className="text-gray-400" />
          <HelpCircle size={18} className="text-gray-400" />
          <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center text-xs text-white font-bold">TG</div>
          <span className="text-sm text-gray-300">Team 6 ▾</span>
        </div>
      </div>

      {/* Header */}
      <div className="flex justify-between items-end mb-6">
        <div className="flex items-center gap-3">
          <div className="bg-[#1a1d27] p-2 rounded-lg border border-[#1f2937]">
             <BarChart2 size={24} className="text-blue-500" />
          </div>
          <div>
            <h2 className="text-white font-bold text-xl">Output / Results</h2>
            <p className="text-xs text-gray-500 mt-1">Simulation results and insights</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-[#1a1d27] border border-[#1f2937] text-white rounded-lg text-sm">
            <Download size={14} /> Download
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700">
            <ExternalLink size={14} /> Export Report
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-6 border-b border-[#1f2937] mb-6 text-sm">
        <button className="pb-3 border-b-2 border-purple-500 text-purple-400 font-medium">Overview</button>
        <button className="pb-3 text-gray-500">Model View</button>
        <button className="pb-3 text-gray-500">KPIs</button>
        <button className="pb-3 text-gray-500">Logs</button>
        <button className="pb-3 text-gray-500">Insights</button>
      </div>

      {/* Scrollable Content Area */}
      <div className="flex-1 space-y-6">
        {/* Model Overview Box */}
        <div className="bg-[#13151a] border border-[#1f2937] rounded-xl p-5">
          <h3 className="text-white font-medium text-sm mb-4">Model Overview</h3>
          <div className="h-48 border border-[#1f2937] rounded-lg border-dashed flex items-center justify-center text-gray-600 bg-[#0b0c10]">
            [ Assembly Line Schematic - Add SVG Here ]
          </div>
        </div>

        {/* KPIs */}
        <div>
          <h3 className="text-white font-medium text-sm mb-4">Key Performance Indicators (KPIs)</h3>
          <div className="grid grid-cols-5 gap-4">
            {kpis.map((kpi, i) => (
              <div key={i} className="bg-[#13151a] border border-[#1f2937] rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <kpi.icon size={14} className={kpi.color} />
                  <span className="text-xs text-gray-400">{kpi.label}</span>
                </div>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-2xl font-bold text-white">{kpi.value}</span>
                  <span className="text-xs text-gray-500">{kpi.unit}</span>
                </div>
                <div className={`flex items-center gap-1 text-[10px] ${kpi.up ? 'text-green-500' : 'text-red-500'}`}>
                  {kpi.up ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                  <span>{kpi.trend}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-3 gap-6 pb-6">
          <div className="col-span-2 bg-[#13151a] border border-[#1f2937] rounded-xl p-5">
            <h3 className="text-white font-medium text-sm mb-4">Throughput Over Time</h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={mockLineData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                  <XAxis dataKey="time" stroke="#4b5563" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#4b5563" fontSize={10} tickLine={false} axisLine={false} />
                  <Line type="monotone" dataKey="v" stroke="#8b5cf6" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
          
          <div className="bg-[#13151a] border border-[#1f2937] rounded-xl p-5">
            <h3 className="text-white font-medium text-sm mb-4">Resource Utilization</h3>
            <div className="h-48 flex items-center justify-center relative">
               <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={mockPieData} innerRadius={50} outerRadius={70} dataKey="value" stroke="none">
                    {mockPieData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pt-2">
                 <span className="text-xl font-bold text-white">91.2%</span>
                 <span className="text-[10px] text-gray-500">Average</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}