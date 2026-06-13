import React, { useState, useEffect } from 'react';
import { ExternalLink, Activity, Zap, Clock, Box as BoxIcon, TrendingUp, TrendingDown, Sun, Moon, HelpCircle, BarChart2 } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import PlantFlowchart from './PlantFlowchart';
import { FactoryScene } from './Factory3D/FactoryScene';
import { plantModelApi } from '../api/plantModelApi';
import { useTheme } from '../context/ThemeContext';



// ─── Utility ──────────────────────────────────────────────────────────────────

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

// ─── Tab definitions ──────────────────────────────────────────────────────────

const TABS = ['Overview', 'Model View'];

// ─── Component ────────────────────────────────────────────────────────────────

export default function ResultsPanel({ data, activeSession, activeSessionObj, activeSessionLabel, messages = [], simtalkCode = '', onUpdateProjectName }) {
  const [activeTab, setActiveTab] = useState('Overview');
  const [viewMode, setViewMode] = useState('3D'); // Default to 3D Digital Twin mode to showcase visualization
  const { theme, toggleTheme } = useTheme();

  // ── Plant model: fetched from backend ────────────────────────────────────
  const [plantModel, setPlantModel] = useState(null);
  const [plantModelLoading, setPlantModelLoading] = useState(false);
  const [plantModelError, setPlantModelError] = useState(null);
  const [defaultSimTalk, setDefaultSimTalk] = useState('');

  const [isEditingProjectName, setIsEditingProjectName] = useState(false);
  const [projectNameDraft, setProjectNameDraft] = useState('');

  const projectName = activeSessionObj?.project_name || '5 Station Assembly Line';

  useEffect(() => {
    setPlantModelLoading(true);
    setPlantModelError(null);
    plantModelApi
      .getPlantModel()
      .then((model) => setPlantModel(model))
      .catch((err) => setPlantModelError(err.message || 'Failed to load plant model'))
      .finally(() => setPlantModelLoading(false));

    plantModelApi
      .getSimTalk()
      .then((res) => setDefaultSimTalk(res.code))
      .catch((err) => console.error("Failed to load default SimTalk", err));
  }, []);

  const stats = data || {};
  const hasExportData = Boolean(activeSession || data || messages.length);
  const placeholderSimtalk = 'No SimTalk code has been generated for this session yet.';
  const visibleSimtalk = (simtalkCode || '').trim() || (defaultSimTalk || '').trim() || placeholderSimtalk;

  const throughputTimeline =
    Array.isArray(stats.throughput_timeline) && stats.throughput_timeline.length > 0
      ? stats.throughput_timeline
      : [
        { time: '00:00', value: 0 },
        { time: '00:20', value: Number(stats.throughput || 0) * 0.6 },
        { time: '00:40', value: Number(stats.throughput || 0) * 0.72 },
        { time: '01:00', value: Number(stats.throughput || 0) * 0.94 },
        { time: '02:00', value: Number(stats.throughput || 0) || 0 },
      ];

  const resourceUtilization =
    Array.isArray(stats.resource_utilization) && stats.resource_utilization.length > 0
      ? stats.resource_utilization
      : [
        { name: 'S1', value: Math.max(0, Number(stats.utilization || 0) - 3), color: '#3b82f6' },
        { name: 'S2', value: Number(stats.utilization || 0), color: '#10b981' },
        { name: 'S3', value: Math.min(100, Number(stats.utilization || 0) + 2), color: '#06b6d4' },
      ];

  const kpis = [
    { label: 'Throughput', value: stats.throughput ?? 0, unit: 'units/hr', trend: '12.5%', up: true, icon: Activity, color: 'text-blue-500' },
    { label: 'Utilization', value: `${stats.utilization ?? 0}%`, unit: '', trend: '8.3%', up: true, icon: Activity, color: 'text-green-500' },
    { label: 'Avg. Cycle Time', value: stats.cycle_time ?? 0, unit: 'sec', trend: '3.2%', up: false, icon: Clock, color: 'text-orange-500' },
    { label: 'WIP', value: stats.wip ?? 0, unit: 'units', trend: '5.1%', up: true, icon: BoxIcon, color: 'text-sky-500' },
    { label: 'Energy Usage', value: stats.energy ?? 0, unit: 'kWh', trend: '2.7%', up: true, icon: Zap, color: 'text-yellow-500' },
  ];

  const handleExportReport = () => {
    const report = [
      '# AI HARNESS - SIMULATION REPORT',
      '================================================================================',
      `Session:      ${activeSessionLabel || 'N/A'}`,
      `Exported At:  ${new Date().toLocaleString()}`,
      `Project:      ${projectName}`,
      '--------------------------------------------------------------------------------',
      '',
      '## 📊 Key Performance Indicators (KPIs)',
      '',
      '| Metric | Value | Unit | Description |',
      '| :--- | :--- | :--- | :--- |',
      `| **Throughput** | ${stats.throughput ?? 0} | units/hr | Total parts assembled per hour |`,
      `| **Utilization** | ${stats.utilization ?? 0}% | | Average operating efficiency |`,
      `| **Avg. Cycle Time** | ${stats.cycle_time ?? 0} | sec | Average cycle time per station |`,
      `| **WIP** | ${stats.wip ?? 0} | units | Work-In-Progress items on the line |`,
      `| **Energy Usage** | ${stats.energy ?? 0} | kWh | Cumulative electrical power consumed |`,
      '',
      '--------------------------------------------------------------------------------',
      '',
      '## 💬 Conversation History & Insights',
      '',
      ...(messages.length
        ? messages.map((message) => {
            const sender = message.sender === 'user' ? '🧑‍💻 User' : '🤖 Assistant';
            return `### **${sender}**\n${message.text || ''}\n`;
          })
        : ['_No chat history recorded for this session._']),
      '',
      '================================================================================',
      '© 2026 AI Harness. Confidential Industrial Simulation Report.',
    ].join('\n');

    const filenameLabel = activeSessionLabel && activeSessionLabel !== 'None'
      ? activeSessionLabel.toLowerCase().replace(/\s+/g, '-')
      : 'latest';
    downloadFile(`simulation-report-${filenameLabel}.md`, report, 'text/markdown;charset=utf-8');
  };

  const handleEditProjectName = () => {
    setProjectNameDraft(projectName);
    setIsEditingProjectName(true);
  };

  const handleSaveProjectName = () => {
    setIsEditingProjectName(false);
    if (projectNameDraft.trim() && projectNameDraft !== projectName) {
      if (onUpdateProjectName && activeSession) {
        onUpdateProjectName(activeSession, projectNameDraft.trim());
      }
    }
  };

  return (
    <div className="p-6 h-full flex flex-col bg-transparent transition-colors duration-300">
      {/* Top bar */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-4 text-gray-500 dark:text-gray-400">
          <span className="text-sm flex items-center gap-2">
            Project: 
            {isEditingProjectName ? (
              <input
                type="text"
                autoFocus
                value={projectNameDraft}
                onChange={(e) => setProjectNameDraft(e.target.value)}
                onBlur={handleSaveProjectName}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveProjectName()}
                className="bg-white dark:bg-[#1a1d27] border border-sky-500 rounded px-2 py-0.5 text-gray-900 dark:text-white font-medium outline-none w-48 text-sm"
              />
            ) : (
              <strong 
                className="text-gray-900 dark:text-white font-medium cursor-pointer hover:text-sky-600 dark:hover:text-sky-400 flex items-center gap-1"
                onClick={handleEditProjectName}
                title="Click to edit project name"
              >
                {projectName} ▾
              </strong>
            )}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={toggleTheme}
            className="p-1.5 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-colors"
            title={theme === 'dark' ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </div>

      {/* Title + actions */}
      <div className="flex justify-between items-end mb-6">
        <div className="flex items-center gap-3">
          <div className="bg-sky-50/50 dark:bg-[#1a1d27]/40 p-2.5 rounded-xl border border-sky-100/30 dark:border-[#1f2937]/50 backdrop-blur-md flex items-center justify-center">
            <BarChart2 size={24} className="text-sky-600 dark:text-sky-400" />
          </div>
          <div>
            <h2 className="text-gray-900 dark:text-white font-bold text-xl">Output / Results</h2>
            <p className="text-xs text-slate-500 dark:text-gray-400 mt-1">Simulation results and insights</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleExportReport}
            disabled={!hasExportData}
            className="flex items-center gap-2 px-4 py-2.5 bg-sky-600 hover:bg-sky-700 dark:bg-sky-600/90 dark:hover:bg-sky-600 text-white rounded-xl text-sm transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 cursor-pointer shadow-md shadow-sky-600/10"
          >
            <ExternalLink size={14} /> Export Report
          </button>
        </div>
      </div>

      {/* Tab bar */}
      <div className="bg-slate-200/50 dark:bg-gray-800/40 p-1 rounded-xl w-fit flex gap-1 mb-6 text-sm">
        {TABS.map((tab) => (
          <button
            key={tab}
            id={`tab-${tab.toLowerCase().replace(/\s+/g, '-')}`}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-1.5 rounded-lg font-semibold transition-all duration-300 cursor-pointer ${
              activeTab === tab
                ? 'bg-sky-600 text-white shadow-sm shadow-sky-600/20'
                : 'text-slate-600 dark:text-gray-400 hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* ── Overview Tab ──────────────────────────────────────────────────────── */}
      {activeTab === 'Overview' && (
        <div className="flex-1 space-y-6">
          <div className="bg-white/60 dark:bg-[#131722]/30 backdrop-blur-md border border-slate-200/30 dark:border-gray-800/40 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="text-gray-900 dark:text-white font-bold text-sm">SimTalk Code</h3>
              </div>
            </div>
            {/* Theme-responsive code block */}
            <pre className="overflow-x-auto rounded-xl border border-slate-200/50 bg-slate-50/70 p-4 text-xs leading-6 text-slate-800 dark:border-gray-800/60 dark:bg-[#090d16]/70 dark:text-slate-200 transition-colors duration-300 font-mono shadow-inner">
              <code>{visibleSimtalk}</code>
            </pre>
          </div>

          <div>
            <h3 className="text-gray-900 dark:text-white font-bold text-sm mb-4">Key Performance Indicators (KPIs)</h3>
            <div className="flex flex-wrap gap-4">
              {kpis.map((kpi, i) => (
                <div
                  key={i}
                  className="flex-1 min-w-[140px] bg-white/60 dark:bg-[#131722]/30 backdrop-blur-md border border-slate-200/30 dark:border-gray-800/40 rounded-xl p-4 shadow-sm hover:shadow-md hover:border-sky-500/30 dark:hover:border-sky-500/30 hover:scale-[1.02] transition-all duration-300"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <kpi.icon size={14} className={`${kpi.color} flex-shrink-0`} />
                    <span className="text-xs text-slate-500 dark:text-gray-400 font-medium">{kpi.label}</span>
                  </div>
                  <div className="flex items-baseline gap-1 mb-2">
                    <span className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">{kpi.value}</span>
                    {kpi.unit && <span className="text-[10px] text-slate-400 dark:text-gray-500 font-semibold">{kpi.unit}</span>}
                  </div>
                  <div className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-bold ${
                    kpi.up 
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-100/50 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-none' 
                      : 'bg-rose-50 text-rose-700 border border-rose-100/50 dark:bg-rose-500/10 dark:text-rose-400 dark:border-none'
                  }`}>
                    {kpi.up ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                    <span>{kpi.trend}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pb-6">
            <div
              className="flex-[2_2_0%] min-w-[300px] bg-white/60 dark:bg-[#131722]/30 backdrop-blur-md border border-slate-200/30 dark:border-gray-800/40 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-gray-700/60 transition-all duration-300"
            >
              <h3 className="text-gray-900 dark:text-white font-bold text-sm mb-4">Throughput Over Time</h3>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={throughputTimeline}>
                    <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#1f2937' : '#f1f5f9'} vertical={false} />
                    <XAxis dataKey="time" stroke={theme === 'dark' ? '#4b5563' : '#94a3b8'} fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke={theme === 'dark' ? '#4b5563' : '#94a3b8'} fontSize={10} tickLine={false} axisLine={false} />
                    <Line type="monotone" dataKey="value" stroke="#0ea5e9" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div
              className="flex-[1_1_0%] min-w-[220px] bg-white/60 dark:bg-[#131722]/30 backdrop-blur-md border border-slate-200/30 dark:border-gray-800/40 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-gray-700/60 transition-all duration-300"
            >
              <h3 className="text-gray-900 dark:text-white font-bold text-sm mb-4">Resource Utilization</h3>
              <div className="h-48 flex items-center justify-center relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={resourceUtilization} innerRadius={50} outerRadius={70} dataKey="value" stroke="none">
                      {resourceUtilization.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pt-2">
                  <span className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">{stats.utilization ?? 0}%</span>
                  <span className="text-[10px] text-slate-400 dark:text-gray-500 font-semibold">Average</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Model View Tab ────────────────────────────────────────────────────── */}
      {activeTab === 'Model View' && (
        <div className="flex-1 overflow-auto pb-6">
          <div className="mb-4 flex flex-wrap justify-between items-center gap-3">
            <div>
              <h3 className="text-gray-900 dark:text-white font-medium text-sm">Plant Model Topology</h3>
              <p className="text-xs text-slate-500 dark:text-gray-400 mt-1">
                Auto-generated from plant JSON. Select view mode to inspect.
              </p>
            </div>
            {/* View Mode Toggle Switcher */}
            <div className="bg-slate-200/50 dark:bg-gray-800/40 p-1 rounded-xl flex gap-1 text-xs select-none">
              <button
                onClick={() => setViewMode('2D')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                  viewMode === '2D'
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-650 dark:text-gray-450 hover:text-slate-905 dark:hover:text-white'
                }`}
              >
                2D Flowchart
              </button>
              <button
                onClick={() => setViewMode('3D')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                  viewMode === '3D'
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-650 dark:text-gray-450 hover:text-slate-905 dark:hover:text-white'
                }`}
              >
                3D Digital Twin
              </button>
            </div>
          </div>
          {plantModelLoading && (
            <div className="flex items-center justify-center h-48 text-gray-500 text-sm">
              <span className="animate-pulse">Loading plant model…</span>
            </div>
          )}
          {plantModelError && !plantModelLoading && (
            <div className="flex items-center justify-center h-48 rounded-xl border border-rose-200 bg-rose-50/50 text-rose-600 dark:border-rose-950/30 dark:bg-rose-950/10 dark:text-rose-400">
              <span className="text-sm font-semibold">⚠ {plantModelError}</span>
            </div>
          )}
          {plantModel && !plantModelLoading && (
            viewMode === '2D' ? (
              <PlantFlowchart plantModel={plantModel} />
            ) : (
              <FactoryScene plantModel={plantModel} />
            )
          )}
        </div>
      )}


    </div>
  );
}
