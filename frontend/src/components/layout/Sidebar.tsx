import React, { useState } from 'react';
import {
  LayoutDashboard,
  Stethoscope,
  MessageSquare,
  TrendingUp,
  FileText,
  BookOpen,
  Activity,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  X,
  Minus,
  Maximize2
} from 'lucide-react';
import { NavTab } from '../../types';

interface SidebarProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  systemStatus: {
    healthy: boolean;
    totalRecords: number;
  };
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  isCollapsed,
  setIsCollapsed,
  systemStatus
}) => {
  const [trafficHover, setTrafficHover] = useState(false);

  const navItems = [
    { id: 'dashboard' as NavTab, label: 'Overview Dashboard', icon: LayoutDashboard, badge: 'Live' },
    { id: 'checker' as NavTab, label: 'AI Symptom Checker', icon: Stethoscope, badge: 'Triage' },
    { id: 'chat' as NavTab, label: 'AI Health Assistant', icon: MessageSquare, badge: 'Interactive' },
    { id: 'analytics' as NavTab, label: 'Population Analytics', icon: TrendingUp, badge: 'Trends' },
    { id: 'history' as NavTab, label: 'Consultation Records', icon: FileText, badge: `${systemStatus.totalRecords}` },
    { id: 'insights' as NavTab, label: 'Clinical Knowledge', icon: BookOpen, badge: '41 Cond.' },
  ];

  return (
    <aside
      className={`relative flex flex-col border-r border-slate-200/70 dark:border-slate-800/70 bg-[#fbfbfc]/85 dark:bg-slate-900/85 backdrop-blur-2xl transition-all duration-300 z-30 select-none ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* macOS Window Controls (Traffic Lights) */}
      <div className="px-5 pt-4 pb-2 flex items-center justify-between">
        <div
          className="flex items-center gap-2 group cursor-pointer"
          onMouseEnter={() => setTrafficHover(true)}
          onMouseLeave={() => setTrafficHover(false)}
        >
          {/* Close (Red) */}
          <button
            type="button"
            className="traffic-btn traffic-btn-close shadow-2xs group-hover:opacity-90"
            title="macOS Close"
          >
            {trafficHover && <X className="w-2 h-2 text-[#4d0000] stroke-[3]" />}
          </button>
          {/* Minimize (Yellow) */}
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="traffic-btn traffic-btn-min shadow-2xs group-hover:opacity-90"
            title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {trafficHover && <Minus className="w-2 h-2 text-[#593d00] stroke-[3]" />}
          </button>
          {/* Maximize (Green) */}
          <button
            type="button"
            onClick={() => {
              if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(() => {});
              } else {
                document.exitFullscreen().catch(() => {});
              }
            }}
            className="traffic-btn traffic-btn-max shadow-2xs group-hover:opacity-90"
            title="Toggle Fullscreen"
          >
            {trafficHover && <Maximize2 className="w-2 h-2 text-[#004d13] stroke-[3]" />}
          </button>
        </div>

        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-slate-800/50 transition-colors"
          title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Brand Header */}
      <div className="flex items-center gap-3 px-4 py-3 mx-2 my-1 rounded-2xl bg-white/60 dark:bg-slate-800/40 border border-slate-200/50 dark:border-slate-700/50 shadow-xs">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-teal-500 to-cyan-500 flex items-center justify-center text-white shadow-xs shrink-0">
          <Activity className="w-5 h-5 animate-pulse" />
        </div>
        {!isCollapsed && (
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-bold tracking-tight text-slate-900 dark:text-white leading-tight flex items-center gap-1">
              Health Condition <span className="text-teal-600 dark:text-teal-400">&amp; Diagonists</span>
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium truncate">
              AI Clinical Intelligence
            </span>
          </div>
        )}
      </div>

      {/* Navigation Links (macOS style grouped items) */}
      <nav className="flex-1 py-3 px-3 space-y-1 overflow-y-auto">
        {!isCollapsed && (
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-1 block">
            Workspaces
          </span>
        )}
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group ${
                isActive
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-[0_1px_3px_rgba(0,0,0,0.06)] border border-slate-200/80 dark:border-slate-700/80 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/40 dark:hover:bg-slate-800/40'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 transition-colors ${
                  isActive
                    ? 'text-teal-600 dark:text-teal-400'
                    : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300'
                }`}
              />
              {!isCollapsed && (
                <div className="flex items-center justify-between w-full">
                  <span className="truncate">{item.label}</span>
                  {item.badge && (
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                        isActive
                          ? 'bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 border border-teal-200/60 dark:border-teal-800/60'
                          : 'bg-slate-200/60 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </nav>

      {/* System Status Footer */}
      <div className="p-3 border-t border-slate-200/60 dark:border-slate-800/60">
        <div
          className={`flex items-center gap-2.5 p-2 rounded-xl bg-white/60 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/60 shadow-2xs ${
            isCollapsed ? 'justify-center' : ''
          }`}
        >
          <div className="relative shrink-0">
            <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <span
              className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full ${
                systemStatus.healthy ? 'bg-emerald-500 animate-ping' : 'bg-amber-500'
              }`}
            />
          </div>
          {!isCollapsed && (
            <div className="flex flex-col min-w-0">
              <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 truncate">
                Clinical Engine v2.0
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                132 Features • 41 Conditions
              </span>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
