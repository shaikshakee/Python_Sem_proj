import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  Download,
  Eye,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  FileSpreadsheet,
  X,
  Sparkles
} from 'lucide-react';
import { ConsultationRecord } from '../../types';
import { fetchConsultations, updateConsultationStatus, getExportCsvUrl, fetchConditions } from '../../services/api';

export const ConsultationHistory: React.FC = () => {
  const [records, setRecords] = useState<ConsultationRecord[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [page, setPage] = useState<number>(1);
  const [limit] = useState<number>(12);

  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [conditionFilter, setConditionFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('created_at');
  const [sortOrder, setSortOrder] = useState<string>('desc');

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Modal inspection state
  const [selectedRecord, setSelectedRecord] = useState<ConsultationRecord | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false);
  const [statusNote, setStatusNote] = useState<string>('');
  const [conditionsList, setConditionsList] = useState<string[]>([]);

  useEffect(() => {
    async function loadConditions() {
      try {
        const conds = await fetchConditions();
        setConditionsList(conds.map((c) => c.name));
      } catch (e) {
        // Fallback
      }
    }
    loadConditions();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetchConsultations({
        page,
        limit,
        search,
        status: statusFilter,
        condition: conditionFilter,
        sort_by: sortBy,
        sort_order: sortOrder,
      });
      setRecords(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (err: any) {
      setError(err.message || 'Failed to load consultation records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [page, statusFilter, conditionFilter, sortBy, sortOrder]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadData();
  };

  const handleStatusChange = async (newStatus: 'unresolved' | 'in_progress' | 'resolved') => {
    if (!selectedRecord) return;
    try {
      setIsUpdatingStatus(true);
      const updated = await updateConsultationStatus(selectedRecord.id, {
        follow_up_status: newStatus,
        notes: statusNote || selectedRecord.notes,
      });
      setSelectedRecord(updated);
      setRecords((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    } catch (e) {
      alert('Failed to update status');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Filter and Actions Toolbar */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Consultation Records &amp; Triage Audit Log
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Total {total} stored consultation sessions across symptom checker and interactive chatbot channels
            </p>
          </div>

          {/* Export to CSV Button */}
          <a
            href={getExportCsvUrl()}
            download="consultations_anonymized_export.csv"
            className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-xs flex items-center justify-center gap-2 transition-all shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4" /> Export Audit Log (CSV)
          </a>
        </div>

        {/* Filter Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2">
          {/* Search Box */}
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by ID or Patient (e.g. CNS-2026)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
            />
          </form>

          {/* Follow-up Status */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
          >
            <option value="all">All Follow-up Statuses</option>
            <option value="unresolved">Unresolved</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>

          {/* Condition Filter */}
          <select
            value={conditionFilter}
            onChange={(e) => {
              setConditionFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
          >
            <option value="all">All Predicted Conditions ({conditionsList.length})</option>
            {conditionsList.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {/* Sorting */}
          <select
            value={`${sortBy}-${sortOrder}`}
            onChange={(e) => {
              const [sb, so] = e.target.value.split('-');
              setSortBy(sb);
              setSortOrder(so);
              setPage(1);
            }}
            className="px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
          >
            <option value="created_at-desc">Newest First</option>
            <option value="created_at-asc">Oldest First</option>
            <option value="severity_score-desc">Highest Severity First</option>
            <option value="confidence-desc">Highest Confidence First</option>
          </select>
        </div>
      </div>

      {/* Consultations Table */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400 animate-pulse">
            Loading consultations from healthcare database...
          </div>
        ) : error ? (
          <div className="p-8 text-center text-xs text-rose-500">{error}</div>
        ) : records.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            No consultations matched your filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase text-[10px] tracking-wider font-semibold">
                <tr>
                  <th className="py-3 px-3 rounded-l-xl">ID</th>
                  <th className="py-3 px-3">Patient</th>
                  <th className="py-3 px-3">Symptoms ({})</th>
                  <th className="py-3 px-3">Model Prediction</th>
                  <th className="py-3 px-3">Confidence</th>
                  <th className="py-3 px-3">Severity</th>
                  <th className="py-3 px-3">Channel</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3 rounded-r-xl text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {records.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-3 font-mono font-medium text-slate-900 dark:text-white">
                      {rec.id}
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                      {rec.user_id}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex flex-wrap gap-1 max-w-[180px]">
                        {rec.symptoms.slice(0, 2).map((s, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-medium truncate max-w-[90px]"
                          >
                            {s.replace(/_/g, ' ')}
                          </span>
                        ))}
                        {rec.symptoms.length > 2 && (
                          <span className="text-[10px] text-slate-400 font-medium">
                            +{rec.symptoms.length - 2}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">
                      {rec.primary_prediction}
                    </td>
                    <td className="py-3 px-3 text-teal-600 dark:text-teal-400 font-bold">
                      {Math.round(rec.confidence * 100)}%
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
                    <td className="py-3 px-3 capitalize text-slate-500 dark:text-slate-400">
                      {rec.consultation_type}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`capitalize font-semibold text-[11px] ${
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
                    <td className="py-3 px-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {rec.created_at ? new Date(rec.created_at).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => setSelectedRecord(rec)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/60 transition-colors"
                        title="View Full Consultation Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
          <span className="text-slate-500 dark:text-slate-400">
            Page {page} of {totalPages} ({total} consultations)
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 disabled:opacity-40 flex items-center gap-1 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Previous
            </button>
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 disabled:opacity-40 flex items-center gap-1 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Individual Consultation Inspection Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 md:p-8 space-y-6">
            <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <span className="text-xs font-mono font-bold text-teal-600 dark:text-teal-400">
                  {selectedRecord.id}
                </span>
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                  {selectedRecord.primary_prediction}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Patient ID: <span className="font-semibold text-slate-700 dark:text-slate-300">{selectedRecord.user_id}</span> • Age Group: {selectedRecord.age_group} • Duration: {selectedRecord.duration_days} days
                </p>
              </div>
              <button
                onClick={() => setSelectedRecord(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Metrics Row */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 font-semibold uppercase">Confidence</span>
                <div className="text-lg font-black text-teal-600 dark:text-teal-400 mt-0.5">
                  {Math.round(selectedRecord.confidence * 100)}%
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 font-semibold uppercase">Severity Score</span>
                <div className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                  {selectedRecord.severity_score}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 font-semibold uppercase">Classification</span>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-1 truncate">
                  {selectedRecord.severity_level}
                </div>
              </div>
            </div>

            {/* Symptoms Reported */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Reported Presentation ({selectedRecord.symptoms.length} symptoms):
              </span>
              <div className="flex flex-wrap gap-2">
                {selectedRecord.symptoms.map((s, i) => (
                  <span
                    key={i}
                    className="px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-medium border border-slate-200 dark:border-slate-700"
                  >
                    {s.replace(/_/g, ' ')}
                  </span>
                ))}
              </div>
            </div>

            {/* Confidence Explanation */}
            {selectedRecord.confidence_explanation && (
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700">
                <span className="font-semibold text-slate-900 dark:text-white">Model Evaluation: </span>
                {selectedRecord.confidence_explanation}
              </div>
            )}

            {/* Follow-up Status Updater */}
            <div className="p-4 rounded-2xl bg-teal-50/50 dark:bg-teal-950/20 border border-teal-200/60 dark:border-teal-800/60 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-teal-950 dark:text-teal-200">
                  Update Follow-up Status:
                </span>
                <span className="text-xs capitalize font-semibold text-teal-700 dark:text-teal-300">
                  Current: {selectedRecord.follow_up_status.replace('_', ' ')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={() => handleStatusChange('unresolved')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border ${
                    selectedRecord.follow_up_status === 'unresolved'
                      ? 'bg-amber-500 text-white border-amber-500'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  Unresolved
                </button>
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={() => handleStatusChange('in_progress')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border ${
                    selectedRecord.follow_up_status === 'in_progress'
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  In Progress
                </button>
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={() => handleStatusChange('resolved')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border ${
                    selectedRecord.follow_up_status === 'resolved'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  Resolved
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setSelectedRecord(null)}
                className="px-5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

