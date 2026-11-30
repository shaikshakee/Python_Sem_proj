import React, { useState } from 'react';
import {
  Sun,
  Moon,
  Bell,
  Search,
  Calendar,
  User,
  Shield,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { NavTab } from '../../types';

interface HeaderProps {
  activeTab: NavTab;
  dateFilter: string;
  setDateFilter: (filter: string) => void;
  isDark: boolean;
  setIsDark: (dark: boolean) => void;
  onSearch?: (query: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  dateFilter,
  setDateFilter,
  isDark,
  setIsDark,
  onSearch,
}) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchVal, setSearchVal] = useState('');

  const titles: Record<NavTab, { title: string; subtitle: string }> = {
    dashboard: {
      title: 'Executive Dashboard',
      subtitle: 'Real-time triage indicators, consultation volumes, and disease prevalence statistics',
    },
    checker: {
      title: 'Clinical Symptom Checker',
      subtitle: 'Multi-symptom triage inference powered by Decision Tree & Calibrated Random Forest models',
    },
    chat: {
      title: 'AI Clinical Conversational Assistant',
      subtitle: 'Interactive guided triage dialogue with adaptive tree questioning and voice support',
    },
    analytics: {
      title: 'Population Health Analytics',
      subtitle: 'Aggregated community consultation trends, symptom surges, and period comparisons',
    },
    history: {
      title: 'Consultation Records & Audit Trail',
      subtitle: 'Searchable pseudonymous patient interaction history with status management and CSV export',
    },
    insights: {
      title: 'Clinical Knowledge & Model Insights',
      subtitle: 'Complete taxonomy of 132 features, 41 conditions, differential guidelines, and safety criteria',
    },
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchVal(e.target.value);
    if (onSearch) onSearch(e.target.value);
  };

  return (
    <header className="sticky top-0 z-20 flex flex-col md:flex-row md:items-center justify-between gap-4 px-6 py-3.5 bg-[#fbfbfc]/80 dark:bg-slate-900/80 backdrop-blur-2xl border-b border-slate-200/70 dark:border-slate-800/70 transition-colors">
      {/* Title & Subtitle */}
      <div>
        <h1 className="text-lg md:text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
          {titles[activeTab].title}
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {titles[activeTab].subtitle}
        </p>
      </div>

      {/* Controls & Actions */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Date Filter Pills (macOS Segmented Control Style) */}
        {['dashboard', 'analytics', 'history'].includes(activeTab) && (
          <div className="flex items-center p-1 rounded-xl bg-slate-200/60 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 text-xs font-medium shadow-2xs">
            <Calendar className="w-3.5 h-3.5 ml-1.5 mr-1 text-slate-400" />
            <button
              onClick={() => setDateFilter('today')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                dateFilter === 'today'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Today
            </button>
            <button
              onClick={() => setDateFilter('7d')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                dateFilter === '7d'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              7 Days
            </button>
            <button
              onClick={() => setDateFilter('30d')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                dateFilter === '30d'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              30 Days
            </button>
            <button
              onClick={() => setDateFilter('all')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                dateFilter === 'all'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All Time
            </button>
          </div>
        )}

        {/* Global Search (macOS Spotlight Pill) */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search symptoms, conditions..."
            value={searchVal}
            onChange={handleSearchChange}
            className="w-40 md:w-52 pl-8 pr-3 py-1.5 text-xs rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 text-slate-800 dark:text-slate-200 placeholder-slate-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-teal-500/30"
          />
        </div>

        {/* Dark Mode Toggle */}
        <button
          onClick={() => setIsDark(!isDark)}
          className="p-1.5 rounded-xl bg-white/80 dark:bg-slate-800/80 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white border border-slate-200/80 dark:border-slate-700/80 shadow-2xs transition-colors"
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
        </button>

        {/* Notifications Popover */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-1.5 rounded-xl bg-white/80 dark:bg-slate-800/80 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white border border-slate-200/80 dark:border-slate-700/80 shadow-2xs transition-colors"
            title="System Notifications"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-teal-500 ring-2 ring-white dark:ring-slate-900" />
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 p-3 rounded-2xl bg-white/95 dark:bg-slate-800/95 backdrop-blur-2xl shadow-2xl border border-slate-200 dark:border-slate-700 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-slate-700">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">System Notifications</span>
                <span className="text-[10px] text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950 px-2 py-0.5 rounded-full font-semibold">
                  Live
                </span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-700/50">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-slate-800 dark:text-slate-200">ML Engine Operational</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Decision Tree and Calibrated Random Forest loaded successfully.</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-700/50">
                  <AlertCircle className="w-4 h-4 text-teal-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-slate-800 dark:text-slate-200">Clinical Data Integrity</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">All analytics calculated from stored consultations with pseudonymous IDs.</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Pill */}
        <div className="flex items-center gap-2 pl-2 pr-2.5 py-1 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs">
          <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-teal-500 to-cyan-500 flex items-center justify-center text-white text-[11px] font-bold shadow-xs">
            CA
          </div>
          <div className="flex flex-col text-left">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-tight">
              Clinician
            </span>
            <span className="text-[9px] text-teal-600 dark:text-teal-400 font-medium leading-tight flex items-center gap-0.5">
              <Shield className="w-2.5 h-2.5" /> Pseudonymous
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};

