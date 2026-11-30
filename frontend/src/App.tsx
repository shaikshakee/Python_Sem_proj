import React, { useState, useEffect } from 'react';
import { NavTab } from './types';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { DashboardOverview } from './components/dashboard/DashboardOverview';
import { SymptomChecker } from './components/checker/SymptomChecker';
import { ChatbotAssistant } from './components/chat/ChatbotAssistant';
import { PopulationAnalytics } from './components/analytics/PopulationAnalytics';
import { ConsultationHistory } from './components/consultations/ConsultationHistory';
import { ClinicalInsights } from './components/insights/ClinicalInsights';
import { fetchHealth } from './services/api';
import {
  Activity,
  Sparkles,
  Stethoscope,
  MessageSquare,
  TrendingUp,
  FileText,
  BookOpen,
  Wifi,
  Battery,
  Search,
  Sliders,
  RotateCcw,
  Play,
  Maximize2,
  Minimize2,
  PanelBottom
} from 'lucide-react';

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [dateFilter, setDateFilter] = useState<string>('30d');
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  
  // Theme state: default dark mode for sleek macOS glass vibrancy
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('theme');
    return saved ? saved === 'dark' : true;
  });

  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showDock, setShowDock] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<string>('');

  const [systemStatus, setSystemStatus] = useState<{
    healthy: boolean;
    totalRecords: number;
  }>({
    healthy: true,
    totalRecords: 150,
  });

  // Clock in macOS Menu Bar
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) +
        '  ' +
        now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Sync theme with document class
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  // Periodic health check
  useEffect(() => {
    async function checkSys() {
      try {
        const h = await fetchHealth();
        setSystemStatus({
          healthy: h.status === 'healthy',
          totalRecords: h.total_records,
        });
      } catch (e) {
        setSystemStatus((prev) => ({ ...prev, healthy: false }));
      }
    }
    checkSys();
    const interval = setInterval(checkSys, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleGlobalSearch = (query: string) => {
    if (!query) return;
    if (activeTab !== 'checker' && activeTab !== 'insights') {
      setActiveTab('insights');
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch(() => {});
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      }).catch(() => {});
    }
  };

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden mac-desktop flex flex-col select-none">
      {/* 1. macOS Top Menu Bar (Unified Glass Translucent Bar) */}
      <div className="h-8 w-full bg-white/75 dark:bg-slate-900/80 backdrop-blur-2xl border-b border-slate-200/70 dark:border-slate-800/80 px-4 flex items-center justify-between text-xs text-slate-800 dark:text-slate-200 z-50 shadow-[0_1px_3px_rgba(0,0,0,0.05)] shrink-0">
        {/* Left Menu Items & Brand */}
        <div className="flex items-center gap-3 md:gap-5">
          {/* Apple Logo */}
          <span 
            onClick={() => setActiveTab('dashboard')}
            className="font-bold text-sm tracking-tight hover:opacity-70 cursor-pointer text-slate-900 dark:text-white"
            title="Overview"
          >
            
          </span>
          <span 
            onClick={() => setActiveTab('dashboard')}
            className="font-bold text-slate-900 dark:text-white cursor-pointer hover:opacity-80 flex items-center gap-1.5"
          >
            Health Condition and Diagonists
          </span>

          {/* macOS Top Workspace Links */}
          <div className="hidden sm:flex items-center gap-1 text-[11px] font-medium pl-2 border-l border-slate-200/70 dark:border-slate-800/70">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-2 py-0.5 rounded-md transition-colors ${
                activeTab === 'dashboard'
                  ? 'bg-slate-200/80 dark:bg-slate-800 text-teal-600 dark:text-teal-400 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab('checker')}
              className={`px-2 py-0.5 rounded-md transition-colors ${
                activeTab === 'checker'
                  ? 'bg-slate-200/80 dark:bg-slate-800 text-teal-600 dark:text-teal-400 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Triage
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className={`px-2 py-0.5 rounded-md transition-colors ${
                activeTab === 'chat'
                  ? 'bg-slate-200/80 dark:bg-slate-800 text-teal-600 dark:text-teal-400 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Assistant
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`px-2 py-0.5 rounded-md transition-colors ${
                activeTab === 'analytics'
                  ? 'bg-slate-200/80 dark:bg-slate-800 text-teal-600 dark:text-teal-400 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Analytics
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-2 py-0.5 rounded-md transition-colors ${
                activeTab === 'history'
                  ? 'bg-slate-200/80 dark:bg-slate-800 text-teal-600 dark:text-teal-400 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Records
            </button>
            <button
              onClick={() => setActiveTab('insights')}
              className={`px-2 py-0.5 rounded-md transition-colors ${
                activeTab === 'insights'
                  ? 'bg-slate-200/80 dark:bg-slate-800 text-teal-600 dark:text-teal-400 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Knowledge
            </button>
          </div>
        </div>

        {/* Right Status Controls */}
        <div className="flex items-center gap-2.5 font-medium text-[11px] text-slate-600 dark:text-slate-300">
          {/* Dock Overlay Toggle */}
          <button
            onClick={() => setShowDock(!showDock)}
            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-colors flex items-center gap-1 ${
              showDock
                ? 'bg-teal-500/15 border-teal-500/30 text-teal-700 dark:text-teal-300'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-200/70 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
            title="Toggle macOS Floating Dock Overlay"
          >
            <PanelBottom className="w-3 h-3" />
            <span className="hidden md:inline">{showDock ? 'Hide Dock' : 'Show Dock'}</span>
          </button>

          {/* Fullscreen Button */}
          <button
            onClick={toggleFullscreen}
            className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[10px] font-semibold border border-slate-200/70 dark:border-slate-700 transition-colors flex items-center gap-1 text-slate-700 dark:text-slate-200"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
            <span className="hidden sm:inline">{isFullscreen ? 'Exit Full' : 'Full Screen'}</span>
          </button>

          <span className="hidden sm:flex items-center gap-1">
            <Wifi className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
          </span>
          <span className="flex items-center gap-1">
            <Battery className="w-3.5 h-3.5" /> 100%
          </span>
          <span className="font-semibold text-slate-800 dark:text-slate-100 ml-1">
            {currentTime || 'Mon Nov 16 12:00 PM'}
          </span>
        </div>
      </div>

      {/* 2. Full-Page macOS Glass Workspace (Fills 100% of the screen) */}
      <div className="flex-1 flex flex-row min-w-0 w-full h-[calc(100vh-2rem)] overflow-hidden relative">
        {/* Persistent macOS Frosted Glass Sidebar */}
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          isCollapsed={isCollapsed}
          setIsCollapsed={setIsCollapsed}
          systemStatus={systemStatus}
        />

        {/* Main Content Area Canvas */}
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-slate-50/50 dark:bg-slate-950/70 backdrop-blur-3xl transition-colors">
          {/* macOS Unified Title & Toolbar Header */}
          <Header
            activeTab={activeTab}
            dateFilter={dateFilter}
            setDateFilter={setDateFilter}
            isDark={isDark}
            setIsDark={setIsDark}
            onSearch={handleGlobalSearch}
          />

          {/* Scrollable View Area with Full-Screen Responsive Width */}
          <main className="flex-1 overflow-y-auto px-4 md:px-8 py-5">
            <div key={activeTab} className="w-full max-w-[1700px] mx-auto mac-tab-content">
              {activeTab === 'dashboard' && (
                <DashboardOverview dateFilter={dateFilter} setActiveTab={setActiveTab} />
              )}
              {activeTab === 'checker' && <SymptomChecker />}
              {activeTab === 'chat' && <ChatbotAssistant />}
              {activeTab === 'analytics' && <PopulationAnalytics dateFilter={dateFilter} />}
              {activeTab === 'history' && <ConsultationHistory />}
              {activeTab === 'insights' && <ClinicalInsights />}
            </div>
          </main>
        </div>

        {/* 3. Optional Floating macOS Glass Dock Overlay */}
        {showDock && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-40 pointer-events-none animate-in fade-in slide-in-from-bottom-3 duration-200">
            <div className="px-4 py-2 rounded-2xl bg-white/80 dark:bg-slate-900/85 backdrop-blur-3xl border border-white/60 dark:border-slate-700/80 shadow-[0_15px_35px_rgba(0,0,0,0.25)] flex items-center gap-3 pointer-events-auto">
              {/* Dashboard Icon */}
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`group relative flex flex-col items-center hover:-translate-y-2 transition-transform duration-200 p-1.5 rounded-xl ${
                  activeTab === 'dashboard' ? 'bg-teal-500/20' : ''
                }`}
                title="Overview Dashboard"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-500 to-cyan-500 flex items-center justify-center text-white shadow-md">
                  <Activity className="w-5 h-5" />
                </div>
                <span className="w-1 h-1 rounded-full bg-slate-800 dark:bg-white mt-1" />
              </button>

              {/* Symptom Checker Icon */}
              <button
                onClick={() => setActiveTab('checker')}
                className={`group relative flex flex-col items-center hover:-translate-y-2 transition-transform duration-200 p-1.5 rounded-xl ${
                  activeTab === 'checker' ? 'bg-teal-500/20' : ''
                }`}
                title="Symptom Checker"
              >
                <div className="w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center text-white shadow-md">
                  <Stethoscope className="w-5 h-5" />
                </div>
              </button>

              {/* AI Chatbot Icon */}
              <button
                onClick={() => setActiveTab('chat')}
                className={`group relative flex flex-col items-center hover:-translate-y-2 transition-transform duration-200 p-1.5 rounded-xl ${
                  activeTab === 'chat' ? 'bg-teal-500/20' : ''
                }`}
                title="AI Health Assistant"
              >
                <div className="w-10 h-10 rounded-xl bg-cyan-600 flex items-center justify-center text-white shadow-md">
                  <MessageSquare className="w-5 h-5" />
                </div>
              </button>

              {/* Population Analytics Icon */}
              <button
                onClick={() => setActiveTab('analytics')}
                className={`group relative flex flex-col items-center hover:-translate-y-2 transition-transform duration-200 p-1.5 rounded-xl ${
                  activeTab === 'analytics' ? 'bg-teal-500/20' : ''
                }`}
                title="Population Analytics"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </button>

              {/* Consultation Records Icon */}
              <button
                onClick={() => setActiveTab('history')}
                className={`group relative flex flex-col items-center hover:-translate-y-2 transition-transform duration-200 p-1.5 rounded-xl ${
                  activeTab === 'history' ? 'bg-teal-500/20' : ''
                }`}
                title="Consultation History"
              >
                <div className="w-10 h-10 rounded-xl bg-slate-700 flex items-center justify-center text-white shadow-md">
                  <FileText className="w-5 h-5" />
                </div>
              </button>

              {/* Clinical Insights Icon */}
              <button
                onClick={() => setActiveTab('insights')}
                className={`group relative flex flex-col items-center hover:-translate-y-2 transition-transform duration-200 p-1.5 rounded-xl ${
                  activeTab === 'insights' ? 'bg-teal-500/20' : ''
                }`}
                title="Clinical Knowledge"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md">
                  <BookOpen className="w-5 h-5" />
                </div>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
