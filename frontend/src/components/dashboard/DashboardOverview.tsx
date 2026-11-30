import React, { useEffect, useState } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import {
  Activity,
  ArrowRight,
  ShieldAlert,
  Clock,
  Sparkles,
  Stethoscope,
  Filter
} from 'lucide-react';
import { KpiCards } from './KpiCards';
import { DashboardSummary, AnalyticsDailyResponse, ConsultationRecord, NavTab } from '../../types';
import { fetchDashboardSummary, fetchDailyAnalytics, fetchConsultations } from '../../services/api';

interface DashboardOverviewProps {
  dateFilter: string;
  setActiveTab: (tab: NavTab) => void;
}

const COLORS = ['#0d9488', '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'];

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({ dateFilter, setActiveTab }) => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [dailyAnalytics, setDailyAnalytics] = useState<AnalyticsDailyResponse | null>(null);
  const [recentConsultations, setRecentConsultations] = useState<ConsultationRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        setLoading(true);
        setError(null);
        const [sumRes, dailyRes, consultRes] = await Promise.all([
          fetchDashboardSummary(dateFilter),
          fetchDailyAnalytics(dateFilter),
          fetchConsultations({ page: 1, limit: 6, sort_by: 'created_at', sort_order: 'desc' })
        ]);
        if (isMounted) {
          setSummary(sumRes);
          setDailyAnalytics(dailyRes);
          setRecentConsultations(consultRes.items);
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err.message || 'Failed to load dashboard data');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, [dateFilter]);

  if (error) {
    return (
      <div className="p-8 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-center">
        <ShieldAlert className="w-10 h-10 mx-auto text-amber-600 dark:text-amber-400 mb-3" />
        <h3 className="text-base font-bold text-amber-900 dark:text-amber-200">Unable to Load Dashboard Data</h3>
        <p className="text-sm text-amber-700 dark:text-amber-400 mt-1 max-w-md mx-auto">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  // Format data for Daily Trend
  const trendData = dailyAnalytics?.daily_trend.map((item) => ({
    date: item.date.slice(5), // MM-DD
    fullDate: item.date,
    consultations: item.consultations,
    uniquePatients: item.unique_patients,
  })) || [];

  // Format condition distribution
  const conditionData = summary?.top_conditions.map((item) => ({
    name: item.name,
    value: item.count,
    percentage: item.percentage,
  })) || [];

  // Format symptom frequency
  const symptomData = summary?.top_symptoms.slice(0, 7).map((item) => ({
    name: item.name,
    count: item.count,
    percentage: item.percentage,
  })) || [];

  // Hourly volume
  const hourlyData = dailyAnalytics?.hourly_distribution.map((h) => ({
    hour: h.label,
    count: h.count,
  })) || [];

  return (
    <div className="space-y-6">
      {/* KPI Cards Row */}
      <KpiCards summary={summary} loading={loading} />

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Consultations & Patient Volume Trend (2 cols) */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                Consultation Volume & Unique Patient Flow
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily aggregated intake volume versus distinct patient pseudonyms
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-medium">
              <span className="flex items-center gap-1.5 text-teal-600 dark:text-teal-400">
                <span className="w-2.5 h-2.5 rounded-full bg-teal-500" /> Consultations
              </span>
              <span className="flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> Unique Patients
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorConsults" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0d9488" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#0d9488" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorPatients" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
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
                <Area
                  type="monotone"
                  dataKey="consultations"
                  stroke="#0d9488"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorConsults)"
                  name="Consultations"
                />
                <Area
                  type="monotone"
                  dataKey="uniquePatients"
                  stroke="#06b6d4"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorPatients)"
                  name="Unique Patients"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Condition Distribution Donut (1 col) */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col">
          <div className="mb-2">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Predicted Conditions Breakdown
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Distribution of model-derived differentials
            </p>
          </div>

          <div className="h-56 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={conditionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {conditionData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: any, name: any) => [`${value} consultations`, name]}
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    borderRadius: '12px',
                    border: 'none',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xl font-bold text-slate-900 dark:text-white">
                {summary?.total_consultations || 0}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wider">
                Assessments
              </span>
            </div>
          </div>

          <div className="mt-2 space-y-1.5 overflow-y-auto max-h-36 pr-1 text-xs">
            {conditionData.slice(0, 5).map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <span className="flex items-center gap-2 truncate max-w-[160px]">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                  />
                  {item.name}
                </span>
                <span className="font-semibold text-slate-900 dark:text-white shrink-0">
                  {item.value} ({item.percentage}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Secondary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Most Frequently Reported Symptoms (2 cols) */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Top Reported Symptoms Frequency
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Aggregated clinical presentation signals across current period
              </p>
            </div>
            <button
              onClick={() => setActiveTab('checker')}
              className="text-xs font-semibold text-teal-600 dark:text-teal-400 hover:text-teal-700 flex items-center gap-1"
            >
              Check Symptoms <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={symptomData}
                margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#94a3b8" opacity={0.2} />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="#64748b" allowDecimals={false} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} stroke="#64748b" width={110} />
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
                <Bar dataKey="count" fill="#0d9488" radius={[0, 6, 6, 0]} barSize={16}>
                  {symptomData.map((_, index) => (
                    <Cell
                      key={`sym-cell-${index}`}
                      fill={index === 0 ? '#0d9488' : index === 1 ? '#06b6d4' : '#38bdf8'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Hourly Volume Bar Chart (1 col) */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              Diurnal Consultation Volume
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Consultation intake volume by hour of day (24h)
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" opacity={0.2} />
                <XAxis
                  dataKey="hour"
                  tick={{ fontSize: 10 }}
                  stroke="#64748b"
                  interval={3}
                />
                <YAxis tick={{ fontSize: 10 }} stroke="#64748b" allowDecimals={false} />
                <Tooltip
                  formatter={(val: any) => [`${val} consults`, 'Volume']}
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    borderRadius: '12px',
                    border: 'none',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#06b6d4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Consultation Activity & Severity Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity Table (2 cols) */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Recent Live Consultations
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Latest pseudonymous patient triage interactions
              </p>
            </div>
            <button
              onClick={() => setActiveTab('history')}
              className="text-xs font-semibold text-teal-600 dark:text-teal-400 hover:text-teal-700 flex items-center gap-1"
            >
              View Full History <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase text-[10px] tracking-wider font-semibold">
                <tr>
                  <th className="py-2.5 px-3 rounded-l-lg">ID</th>
                  <th className="py-2.5 px-3">Patient</th>
                  <th className="py-2.5 px-3">Primary Prediction</th>
                  <th className="py-2.5 px-3">Severity</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 rounded-r-lg">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentConsultations.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-3 font-mono font-medium text-slate-800 dark:text-slate-200">
                      {rec.id}
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                      {rec.user_id}
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                      {rec.primary_prediction}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          rec.severity_level === 'Severe'
                            ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                            : rec.severity_level === 'Moderate to High'
                            ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                            : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {rec.severity_level}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`capitalize font-medium ${
                          rec.follow_up_status === 'resolved'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : rec.follow_up_status === 'in_progress'
                            ? 'text-teal-600 dark:text-teal-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {rec.follow_up_status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-500 dark:text-slate-400">
                      {rec.created_at ? new Date(rec.created_at).toLocaleDateString() : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Severity Triage Breakdown (1 col) */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-1">
              Triage Severity Distribution
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Patient stratification based on severity scoring formula
            </p>

            <div className="space-y-3">
              {[
                { label: 'Mild (Score ≤ 7)', count: summary?.severity_distribution.Mild || 0, color: 'bg-emerald-500' },
                { label: 'Moderate (Score 8 - 13)', count: summary?.severity_distribution.Moderate || 0, color: 'bg-teal-500' },
                { label: 'Moderate to High (Score 14 - 18)', count: summary?.severity_distribution['Moderate to High'] || 0, color: 'bg-amber-500' },
                { label: 'Severe (Score > 18)', count: summary?.severity_distribution.Severe || 0, color: 'bg-rose-500' },
              ].map((item, i) => {
                const total = summary?.total_consultations || 1;
                const pct = Math.round((item.count / total) * 100);
                return (
                  <div key={i} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-300">{item.label}</span>
                      <span className="font-bold text-slate-900 dark:text-white">{item.count} ({pct}%)</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className={`h-full rounded-full ${item.color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 p-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200/60 dark:border-teal-800/60">
            <div className="flex items-start gap-2 text-xs">
              <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
              <div className="text-teal-900 dark:text-teal-200">
                <span className="font-bold">Clinical Guidance:</span> Score &gt; 13 triggers recommendation for direct clinical consultation.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Critical Data Integrity & Legal Medical Disclaimer Banner */}
      <div className="p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-400 space-y-1">
        <p className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <ShieldAlert className="w-4 h-4 text-teal-600 dark:text-teal-400" />
          Data Integrity Notice & Medical Disclaimer
        </p>
        <p>
          {summary?.data_source_note || 'Statistics reflect actual stored consultation records and do not represent generalized epidemiological disease incidence.'}
        </p>
        <p className="text-[11px] text-slate-500 dark:text-slate-500">
          Model predictions are intended strictly for educational triage support and do not constitute a verified medical diagnosis. In case of medical emergencies, dial local emergency services immediately.
        </p>
      </div>
    </div>
  );
};

