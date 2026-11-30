import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Calendar,
  Users,
  Activity,
  HeartPulse,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Info,
  ShieldAlert,
  BarChart3
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import { AnalyticsDailyResponse, DashboardSummary } from '../../types';
import { fetchDailyAnalytics, fetchDashboardSummary } from '../../services/api';

interface PopulationAnalyticsProps {
  dateFilter: string;
}

export const PopulationAnalytics: React.FC<PopulationAnalyticsProps> = ({ dateFilter }) => {
  const [analytics, setAnalytics] = useState<AnalyticsDailyResponse | null>(null);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        setLoading(true);
        setError(null);
        const [dailyRes, sumRes] = await Promise.all([
          fetchDailyAnalytics(dateFilter),
          fetchDashboardSummary(dateFilter),
        ]);
        if (isMounted) {
          setAnalytics(dailyRes);
          setSummary(sumRes);
        }
      } catch (err: any) {
        if (isMounted) setError(err.message || 'Failed to load population analytics data');
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, [dateFilter]);

  if (loading || !analytics || !summary) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-100 dark:bg-slate-800/60" />
          ))}
        </div>
        <div className="h-80 rounded-2xl bg-slate-100 dark:bg-slate-800/60" />
      </div>
    );
  }

  const periodGrowth = analytics.period_comparison.growth_pct;
  const isPositiveGrowth = periodGrowth >= 0;

  // Chart data
  const trendLineData = analytics.daily_trend.map((d) => ({
    date: d.date.slice(5),
    fullDate: d.date,
    consultations: d.consultations,
    uniquePatients: d.unique_patients,
  }));

  const symptomBarData = summary.top_symptoms.slice(0, 8).map((s) => ({
    name: s.name,
    count: s.count,
    percentage: s.percentage,
  }));

  const conditionBarData = summary.top_conditions.slice(0, 8).map((c) => ({
    name: c.name,
    count: c.count,
    percentage: c.percentage,
  }));

  return (
    <div className="space-y-6">
      {/* Critical Data Integrity Banner */}
      <div className="p-4 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200/80 dark:border-teal-800/80 flex items-start gap-3">
        <Info className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
        <div className="text-xs text-teal-950 dark:text-teal-200 space-y-1">
          <p className="font-bold">
            Data Integrity Standard &amp; Triage Attribution
          </p>
          <p className="leading-relaxed">
            All indicators represent AI triage platform utilization based on stored records for{' '}
            <span className="font-semibold">{analytics.period}</span>. Reported symptoms and model-predicted conditions represent user self-reports and decision-tree inference, not confirmed epidemiological prevalence or clinical diagnoses in the general population.
          </p>
        </div>
      </div>

      {/* A. Daily Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Today vs Yesterday */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Consultations Today / Yesterday
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {summary.consultations_today}
            </span>
            <span className="text-xs text-slate-400">/ {summary.consultations_yesterday} yesterday</span>
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-xs font-semibold">
            {summary.daily_growth_pct >= 0 ? (
              <span className="text-emerald-600 dark:text-emerald-400 flex items-center">
                <ArrowUpRight className="w-3.5 h-3.5" /> +{summary.daily_growth_pct}%
              </span>
            ) : (
              <span className="text-rose-600 dark:text-rose-400 flex items-center">
                <ArrowDownRight className="w-3.5 h-3.5" /> {summary.daily_growth_pct}%
              </span>
            )}
            <span className="text-slate-400 text-[11px] font-normal">daily pace</span>
          </div>
        </div>

        {/* Unique Patient Ratio */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Distinct Users vs Volume
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {summary.unique_patients}
            </span>
            <span className="text-xs text-slate-400">
              ({summary.total_consultations} consults)
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Avg {((summary.total_consultations / Math.max(summary.unique_patients, 1))).toFixed(1)} interactions/patient
          </div>
        </div>

        {/* Top Signal Today */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Leading Reported Symptom
          </span>
          <div className="text-xl font-bold text-slate-900 dark:text-white mt-2 truncate">
            {summary.top_symptoms[0]?.name || 'None'}
          </div>
          <div className="mt-2 text-xs text-teal-600 dark:text-teal-400 font-semibold">
            {summary.top_symptoms[0]?.count || 0} reports ({summary.top_symptoms[0]?.percentage || 0}%)
          </div>
        </div>

        {/* Period-Over-Period Trend */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Period-over-Period Delta
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {isPositiveGrowth ? `+${periodGrowth}%` : `${periodGrowth}%`}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {analytics.period_comparison.current_period_count} vs {analytics.period_comparison.previous_period_count} prior
          </div>
        </div>
      </div>

      {/* C. Daily Trend Line Chart */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Daily Population Consultation Velocity
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Longitudinal tracking of total intake sessions vs identifiable patients
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5 text-teal-600 dark:text-teal-400 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-500" /> Consultations
            </span>
            <span className="flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> Unique Patients
            </span>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trendLineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" opacity={0.2} />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#64748b" />
              <YAxis tick={{ fontSize: 11 }} stroke="#64748b" allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(15, 23, 42, 0.9)',
                  borderRadius: '12px',
                  border: 'none',
                  color: '#fff',
                  fontSize: '12px',
                }}
              />
              <Line
                type="monotone"
                dataKey="consultations"
                stroke="#0d9488"
                strokeWidth={3}
                dot={{ r: 3, fill: '#0d9488' }}
                activeDot={{ r: 5 }}
                name="Consultations"
              />
              <Line
                type="monotone"
                dataKey="uniquePatients"
                stroke="#06b6d4"
                strokeWidth={2}
                dot={{ r: 2, fill: '#06b6d4' }}
                name="Unique Patients"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* D & E: Symptom-Frequency & Predicted-Condition Bar Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Symptom Frequency Bar Chart */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Reported Symptoms Frequency
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Aggregated frequency of user-reported clinical signals
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={symptomBarData} margin={{ top: 5, right: 20, left: 35, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#94a3b8" opacity={0.2} />
                <XAxis type="number" tick={{ fontSize: 10 }} stroke="#64748b" allowDecimals={false} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} stroke="#64748b" width={110} />
                <Tooltip
                  formatter={(val: any) => [`${val} reports`, 'Count']}
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    borderRadius: '12px',
                    border: 'none',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#0d9488" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Condition Distribution Bar Chart */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Model-Predicted Conditions Frequency
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Predicted classification outcomes across consultation cohort
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={conditionBarData} margin={{ top: 5, right: 20, left: 35, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#94a3b8" opacity={0.2} />
                <XAxis type="number" tick={{ fontSize: 10 }} stroke="#64748b" allowDecimals={false} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} stroke="#64748b" width={110} />
                <Tooltip
                  formatter={(val: any) => [`${val} predictions`, 'Count']}
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    borderRadius: '12px',
                    border: 'none',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#06b6d4" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* B. Date-wise Consultation Table */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Daily Consultation Audit Matrix
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Granular daily volume, primary clinical signals, and trajectory indicators
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase text-[10px] tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-3 rounded-l-xl">Date</th>
                <th className="py-3 px-3">Consultations</th>
                <th className="py-3 px-3">Unique Patients</th>
                <th className="py-3 px-3">Top Reported Symptom</th>
                <th className="py-3 px-3">Top Predicted Condition</th>
                <th className="py-3 px-3 rounded-r-xl">Change from Prior</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {analytics.daily_trend.slice().reverse().map((day) => (
                <tr key={day.date} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-3 font-semibold text-slate-800 dark:text-slate-200">
                    {day.date}
                  </td>
                  <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">
                    {day.consultations}
                  </td>
                  <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                    {day.unique_patients}
                  </td>
                  <td className="py-3 px-3 text-teal-700 dark:text-teal-300 font-medium">
                    {day.top_symptom}
                  </td>
                  <td className="py-3 px-3 text-slate-800 dark:text-slate-200">
                    {day.top_condition}
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        day.growth_from_prev_pct >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {day.growth_from_prev_pct >= 0 ? '+' : ''}
                      {day.growth_from_prev_pct}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

