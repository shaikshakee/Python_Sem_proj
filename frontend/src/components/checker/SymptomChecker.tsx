import React, { useState, useEffect } from 'react';
import {
  Search,
  X,
  Stethoscope,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Shield,
  RotateCcw,
  ArrowRight,
  HelpCircle,
  Activity,
  Layers
} from 'lucide-react';
import { SymptomInfo, PredictResponse } from '../../types';
import { fetchSymptoms, submitPrediction } from '../../services/api';

export const SymptomChecker: React.FC = () => {
  const [symptomsTaxonomy, setSymptomsTaxonomy] = useState<SymptomInfo[]>([]);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  
  const [durationDays, setDurationDays] = useState<number>(3);
  const [ageGroup, setAgeGroup] = useState<string>('18-35');
  const [userConsented, setUserConsented] = useState<boolean>(true);
  
  const [loading, setLoading] = useState<boolean>(false);
  const [initLoading, setInitLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PredictResponse | null>(null);

  useEffect(() => {
    async function init() {
      try {
        setInitLoading(true);
        const syms = await fetchSymptoms();
        setSymptomsTaxonomy(syms);
      } catch (err: any) {
        setError(err.message || 'Failed to load symptoms dictionary');
      } finally {
        setInitLoading(false);
      }
    }
    init();
  }, []);

  const categories = ['All', ...Array.from(new Set(symptomsTaxonomy.map((s) => s.category)))];

  const filteredSymptoms = symptomsTaxonomy.filter((sym) => {
    const matchesSearch =
      sym.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sym.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || sym.category === selectedCategory;
    const notSelected = !selectedSymptoms.includes(sym.id);
    return matchesSearch && matchesCategory && notSelected;
  });

  const handleAddSymptom = (symId: string) => {
    if (!selectedSymptoms.includes(symId)) {
      setSelectedSymptoms([...selectedSymptoms, symId]);
      setSearchTerm('');
    }
  };

  const handleRemoveSymptom = (symId: string) => {
    setSelectedSymptoms(selectedSymptoms.filter((id) => id !== symId));
  };

  const handleAddSuggested = (symTitle: string) => {
    // Find matching symptom by formatted name
    const match = symptomsTaxonomy.find((s) => s.name.toLowerCase() === symTitle.toLowerCase());
    if (match && !selectedSymptoms.includes(match.id)) {
      setSelectedSymptoms([...selectedSymptoms, match.id]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSymptoms.length === 0) {
      setError('Please select at least one symptom from the clinical taxonomy.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const res = await submitPrediction({
        symptoms: selectedSymptoms,
        duration_days: durationDays,
        age_group: ageGroup,
        user_consented: userConsented,
      });
      setResult(res);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setError(err.message || 'Diagnostic assessment failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSelectedSymptoms([]);
    setResult(null);
    setError(null);
    setSearchTerm('');
    setDurationDays(3);
  };

  if (initLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 space-y-4">
        <Stethoscope className="w-10 h-10 text-teal-600 animate-bounce" />
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
          Loading clinical symptom dictionary (132 features)...
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* If a Result Card is Active, Show the Comprehensive Result */}
      {result ? (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-200">
          {/* Main Assessment Header Card */}
          <div className="p-6 md:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 w-80 h-80 bg-teal-500/5 rounded-full blur-3xl pointer-events-none" />

            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-teal-100 dark:bg-teal-950/80 text-teal-800 dark:text-teal-300">
                    AI Clinical Triage Result
                  </span>
                  {result.consultation_id && (
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      ID: {result.consultation_id}
                    </span>
                  )}
                </div>
                <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white pt-2">
                  {result.primary_prediction}
                </h2>
                {result.secondary_prediction && (
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Differential Consideration:{' '}
                    <span className="font-semibold text-teal-600 dark:text-teal-400">
                      {result.secondary_prediction}
                    </span>
                  </p>
                )}
              </div>

              {/* Confidence Score Pill */}
              <div className="flex flex-col md:items-end">
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Model Confidence</span>
                    <div className="text-2xl font-black text-teal-600 dark:text-teal-400">
                      {Math.round(result.confidence * 100)}%
                    </div>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 flex items-center justify-center text-teal-600 dark:text-teal-400">
                    <Sparkles className="w-6 h-6" />
                  </div>
                </div>
                <span className="text-[11px] text-slate-400 text-right mt-1 max-w-[200px]">
                  Calibrated Decision Tree &amp; Random Forest ensemble score
                </span>
              </div>
            </div>

            {/* Severity & Urgency Warning Banner */}
            <div
              className={`mt-6 p-4 rounded-2xl border flex items-start gap-3.5 ${
                result.severity_level === 'Severe'
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-900 dark:text-rose-200'
                  : result.severity_level === 'Moderate to High'
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-200'
                  : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-900 dark:text-emerald-200'
              }`}
            >
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <div className="flex items-center gap-2 font-bold text-sm">
                  <span>Triage Classification: {result.severity_level}</span>
                  <span className="text-xs font-normal opacity-80">(Score: {result.severity_score})</span>
                </div>
                <p className="text-xs mt-0.5 leading-relaxed font-medium">
                  {result.urgency_recommendation}
                </p>
              </div>
            </div>

            {/* Confidence Explanation */}
            <div className="mt-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 text-xs text-slate-600 dark:text-slate-300">
              <span className="font-semibold text-slate-800 dark:text-slate-200">Clinical Reasoning: </span>
              {result.confidence_explanation}
            </div>

            {/* Submitted Symptoms Chips */}
            <div className="mt-6">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Reported Presentation ({result.symptoms_formatted.length})
              </span>
              <div className="flex flex-wrap gap-2 mt-2">
                {result.symptoms_formatted.map((sym, i) => (
                  <span
                    key={i}
                    className="px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-medium border border-slate-200/80 dark:border-slate-700/80 flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    {sym}
                  </span>
                ))}
              </div>
            </div>

            {/* Clinical Condition Description & Precaution Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
              {/* Description */}
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  Clinical Overview
                </h3>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {result.description}
                </p>
              </div>

              {/* Precautions */}
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Shield className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  Recommended Care &amp; Measures
                </h3>
                <div className="space-y-2">
                  {result.precautions.map((prec, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-700 dark:text-slate-300"
                    >
                      <span className="w-5 h-5 rounded-full bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300 flex items-center justify-center font-bold text-[10px] shrink-0">
                        {i + 1}
                      </span>
                      <span>{prec}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Suggested Follow-up Questions */}
            {result.suggested_followups && result.suggested_followups.length > 0 && (
              <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4 text-cyan-600" />
                    Additional Characteristic Symptoms to Consider
                  </h3>
                  <span className="text-[11px] text-slate-400">Click to add to assessment</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {result.suggested_followups.map((sym, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleAddSuggested(sym)}
                      className="px-3 py-1 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 hover:bg-cyan-100 dark:hover:bg-cyan-900/60 text-cyan-800 dark:text-cyan-300 text-xs font-medium border border-cyan-200/60 dark:border-cyan-800/60 transition-colors flex items-center gap-1.5"
                    >
                      + {sym}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Legal Medical Disclaimer */}
            <div className="mt-6 p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-bold text-slate-700 dark:text-slate-300">LEGAL &amp; MEDICAL DISCLAIMER: </span>
              {result.disclaimer}
            </div>

            {/* Actions Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 mt-8 pt-6 border-t border-slate-100 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Recorded on {new Date(result.timestamp).toLocaleString()}
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleReset}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center gap-2 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" /> Start Another Assessment
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Symptom Submission Form */
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-start gap-3 text-xs text-rose-800 dark:text-rose-200">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Step 1: Symptom Selector Card */}
          <div className="p-6 md:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Stethoscope className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                  Select Experiencing Symptoms
                </h2>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {selectedSymptoms.length} selected
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Search or select from our standardized clinical dictionary of 132 validated symptom features
              </p>
            </div>

            {/* Selected Symptoms Chips */}
            {selectedSymptoms.length > 0 && (
              <div className="p-4 rounded-2xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-200/60 dark:border-teal-800/60 space-y-2">
                <span className="text-xs font-semibold text-teal-900 dark:text-teal-200">
                  Confirmed Symptoms:
                </span>
                <div className="flex flex-wrap gap-2">
                  {selectedSymptoms.map((symId) => {
                    const info = symptomsTaxonomy.find((s) => s.id === symId);
                    return (
                      <span
                        key={symId}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 text-white text-xs font-medium shadow-xs animate-in zoom-in-95 duration-150"
                      >
                        {info?.name || symId}
                        <button
                          type="button"
                          onClick={() => handleRemoveSymptom(symId)}
                          className="hover:text-teal-200 p-0.5 rounded-full"
                          title="Remove symptom"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Search Input & Category Filters */}
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Type to search symptoms (e.g. fever, headache, vomiting, joint pain)..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                />
              </div>

              {/* Category Pills */}
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1 rounded-xl text-xs font-medium transition-colors ${
                      selectedCategory === cat
                        ? 'bg-teal-600 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Available Symptoms Grid */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Available Clinical Features ({filteredSymptoms.length})
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-60 overflow-y-auto p-1 pr-2">
                {filteredSymptoms.slice(0, 32).map((sym) => (
                  <button
                    key={sym.id}
                    type="button"
                    onClick={() => handleAddSymptom(sym.id)}
                    className="p-2.5 rounded-xl text-left bg-slate-50 dark:bg-slate-800/60 hover:bg-teal-50 dark:hover:bg-teal-950/50 border border-slate-200/60 dark:border-slate-700/60 hover:border-teal-300 dark:hover:border-teal-700 transition-all group"
                  >
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-200 group-hover:text-teal-700 dark:group-hover:text-teal-300 block truncate">
                      {sym.name}
                    </span>
                    <span className="text-[10px] text-slate-400 block truncate">
                      {sym.category} • Sev {sym.severity}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Step 2: Clinical Parameters (Duration, Age, Consent) */}
          <div className="p-6 md:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-teal-600 dark:text-teal-400" />
              Symptom Duration &amp; Demographics
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Duration Slider / Input */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">
                    Symptom Duration (Days):
                  </label>
                  <span className="font-bold text-teal-600 dark:text-teal-400 text-sm">
                    {durationDays} {durationDays === 1 ? 'day' : 'days'}
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="30"
                  value={durationDays}
                  onChange={(e) => setDurationDays(parseInt(e.target.value) || 1)}
                  className="w-full accent-teal-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>1 day</span>
                  <span>7 days</span>
                  <span>14 days</span>
                  <span>30+ days</span>
                </div>
              </div>

              {/* Age Group */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                  Patient Age Group:
                </label>
                <select
                  value={ageGroup}
                  onChange={(e) => setAgeGroup(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                >
                  <option value="Under 18">Under 18</option>
                  <option value="18-35">18 - 35 years</option>
                  <option value="36-50">36 - 50 years</option>
                  <option value="51-65">51 - 65 years</option>
                  <option value="65+">65+ years</option>
                  <option value="Unspecified">Prefer not to say</option>
                </select>
              </div>
            </div>

            {/* Consent Checkbox */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={userConsented}
                  onChange={(e) => setUserConsented(e.target.checked)}
                  className="mt-0.5 rounded text-teal-600 focus:ring-teal-500 accent-teal-600"
                />
                <span className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  I consent to the pseudonymous collection and storage of this symptom assessment for population health analytics and clinical decision audit trails. No direct personally identifiable health records (PII) are stored.
                </span>
              </label>
            </div>
          </div>

          {/* Submission Bar */}
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="px-5 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-colors"
            >
              Clear Selection
            </button>
            <button
              type="submit"
              disabled={loading || selectedSymptoms.length === 0}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white text-xs font-bold shadow-md shadow-teal-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-all"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Running Clinical Inference...
                </>
              ) : (
                <>
                  Run AI Triage Assessment <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

