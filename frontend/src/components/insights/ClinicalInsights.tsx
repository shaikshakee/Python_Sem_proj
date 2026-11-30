import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Search,
  ShieldAlert,
  Cpu,
  Database,
  Layers,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { ConditionInfo, SymptomInfo } from '../../types';
import { fetchConditions, fetchSymptoms } from '../../services/api';

export const ClinicalInsights: React.FC = () => {
  const [conditions, setConditions] = useState<ConditionInfo[]>([]);
  const [symptoms, setSymptoms] = useState<SymptomInfo[]>([]);
  const [search, setSearch] = useState<string>('');
  const [expandedCondition, setExpandedCondition] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const [c, s] = await Promise.all([fetchConditions(), fetchSymptoms()]);
        setConditions(c);
        setSymptoms(s);
      } catch (e) {
        // Fallback
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filteredConditions = conditions.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Architecture Header Banner */}
      <div className="p-6 md:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
        <div>
          <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300">
            Clinical Decision Support Architecture
          </span>
          <h2 className="text-xl md:text-2xl font-extrabold text-slate-900 dark:text-white mt-2">
            Model Pipeline, Feature Space &amp; Safety Protocols
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-3xl leading-relaxed">
            This platform couples exact Decision Tree pathing with an ensemble Random Forest classifier calibrated on 4,920 multidimensional training records across 132 validated clinical symptom features.
          </p>
        </div>

        {/* 3 Pillars Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700 space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
              <Cpu className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              Dual-Model Inference
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Preserves the original recursive Decision Tree traversal while augmenting with Random Forest ensemble voting to calculate calibrated, transparent probabilities without inventing false certainty.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700 space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
              <Database className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              132 Verified Features
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Standardized clinical vocabulary indexed by weighted symptom severity (1 to 7). Includes duration-adjusted risk escalation formula: <code className="text-teal-600">(Sum * Days) / (Count + 1)</code>.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700 space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
              <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              Medical Safety Boundaries
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              All outputs are labeled as model-predicted differentials rather than definitive diagnoses. Clear urgency escalation triggers when severity exceeds threshold (&gt; 13) or high-risk signals are present.
            </p>
          </div>
        </div>
      </div>

      {/* Disease Taxonomy Explorer */}
      <div className="p-6 md:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              Supported Conditions Taxonomy ({conditions.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Validated clinical conditions with peer-reviewed descriptions and 4-tier precaution plans
            </p>
          </div>

          {/* Search box */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search conditions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/30"
            />
          </div>
        </div>

        {/* Condition Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredConditions.map((cond) => {
            const isExpanded = expandedCondition === cond.name;
            return (
              <div
                key={cond.name}
                className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 space-y-3 transition-all"
              >
                <div className="flex items-start justify-between">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                    {cond.name}
                  </h4>
                  <button
                    onClick={() => setExpandedCondition(isExpanded ? null : cond.name)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    title={isExpanded ? 'Collapse' : 'Expand Details'}
                  >
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                  {cond.description}
                </p>

                {isExpanded && (
                  <div className="pt-3 border-t border-slate-200/60 dark:border-slate-700/60 space-y-2 animate-in fade-in duration-150">
                    <span className="text-[11px] font-bold text-teal-700 dark:text-teal-300 uppercase tracking-wider block">
                      Recommended Precautionary Measures:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {cond.precautions.map((p, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-1.5 p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-[11px]"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                          <span>{p}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

