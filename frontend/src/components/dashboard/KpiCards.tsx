import React from 'react';
import {
  MessageSquare,
  Users,
  CalendarCheck,
  TrendingUp,
  AlertCircle,
  Activity,
  HeartPulse,
  CheckCircle2
} from 'lucide-react';
import { DashboardSummary } from '../../types';

interface KpiCardsProps {
  summary: DashboardSummary | null;
  loading: boolean;
}

export const KpiCards: React.FC<KpiCardsProps> = ({ summary, loading }) => {
  if (loading || !summary) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="h-28 rounded-2xl bg-slate-100 dark:bg-slate-800/60 animate-pulse border border-slate-200/50 dark:border-slate-700/50"
          />
        ))}
      </div>
    );
  }

  const topSymptomName = summary.top_symptoms.length > 0 ? summary.top_symptoms[0].name : 'N/A';
  const topSymptomCount = summary.top_symptoms.length > 0 ? summary.top_symptoms[0].count : 0;
  
  const topConditionName = summary.top_conditions.length > 0 ? summary.top_conditions[0].name : 'N/A';
  const topConditionCount = summary.top_conditions.length > 0 ? summary.top_conditions[0].count : 0;

  const kpis = [
    {
      label: 'Total Consultations',
      value: summary.total_consultations.toLocaleString(),
      subtext: `Covering ${summary.coverage_period.label}`,
      icon: MessageSquare,
      color: 'teal',
      trend: `${summary.total_consultations} stored records`,
    },
    {
      label: 'Consultations Today',
      value: summary.consultations_today.toLocaleString(),
      subtext: `${summary.consultations_yesterday} yesterday`,
      icon: CalendarCheck,
      color: 'cyan',
      trend: `${summary.daily_growth_pct >= 0 ? '+' : ''}${summary.daily_growth_pct}% vs yesterday`,
      trendPositive: summary.daily_growth_pct >= 0,
    },
    {
      label: 'Unique Patients',
      value: summary.unique_patients.toLocaleString(),
      subtext: `${((summary.total_consultations / Math.max(summary.unique_patients, 1))).toFixed(1)} avg consults/user`,
      icon: Users,
      color: 'blue',
      trend: 'Distinct pseudonyms',
    },
    {
      label: 'Top Reported Symptom',
      value: topSymptomName,
      subtext: `${topSymptomCount} reports (${summary.top_symptoms[0]?.percentage || 0}%)`,
      icon: Activity,
      color: 'emerald',
      trend: 'Leading clinical trigger',
    },
    {
      label: 'Top Predicted Condition',
      value: topConditionName,
      subtext: `${topConditionCount} occurrences (${summary.top_conditions[0]?.percentage || 0}%)`,
      icon: HeartPulse,
      color: 'indigo',
      trend: 'Model top differential',
    },
    {
      label: 'Unresolved Follow-ups',
      value: summary.follow_up_unresolved.toLocaleString(),
      subtext: `${summary.follow_up_in_progress} in progress • ${summary.follow_up_resolved} resolved`,
      icon: AlertCircle,
      color: 'amber',
      trend: `${summary.follow_up_rate_pct}% resolved/in progress`,
    },
    {
      label: 'Daily Growth',
      value: `${summary.daily_growth_pct >= 0 ? '+' : ''}${summary.daily_growth_pct}%`,
      subtext: 'Consultation volume change',
      icon: TrendingUp,
      color: 'purple',
      trend: summary.daily_growth_pct >= 0 ? 'Surging' : 'Decreasing',
      trendPositive: summary.daily_growth_pct >= 0,
    },
    {
      label: 'Resolved Triage Rate',
      value: `${summary.follow_up_rate_pct}%`,
      subtext: `${summary.follow_up_resolved} cases completed`,
      icon: CheckCircle2,
      color: 'emerald',
      trend: 'Triage effectiveness',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {kpis.map((kpi, index) => {
        const Icon = kpi.icon;
        return (
          <div
            key={index}
            className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-md transition-all group"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {kpi.label}
              </span>
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800 group-hover:scale-110 transition-transform">
                <Icon className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              </div>
            </div>

            <div className="flex items-baseline gap-2">
              <div className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-white truncate">
                {kpi.value}
              </div>
            </div>

            <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-[11px]">
              <span className="text-slate-500 dark:text-slate-400 truncate max-w-[140px]">
                {kpi.subtext}
              </span>
              <span
                className={`font-semibold shrink-0 ${
                  kpi.trendPositive !== undefined
                    ? kpi.trendPositive
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                    : 'text-teal-600 dark:text-teal-400'
                }`}
              >
                {kpi.trend}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

