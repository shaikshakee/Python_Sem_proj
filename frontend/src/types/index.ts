export interface SymptomInfo {
  id: string;
  name: string;
  category: string;
  severity: number;
}

export interface ConditionInfo {
  name: string;
  description: string;
  precautions: string[];
}

export interface PredictRequest {
  symptoms: string[];
  duration_days: number;
  age_group?: string;
  user_id?: string;
  user_consented: boolean;
}

export interface PredictResponse {
  consultation_id?: string;
  primary_prediction: string;
  secondary_prediction?: string | null;
  confidence: number;
  confidence_explanation: string;
  symptoms_submitted: string[];
  symptoms_formatted: string[];
  severity_score: number;
  severity_level: string;
  urgency_recommendation: string;
  description: string;
  precautions: string[];
  suggested_followups: string[];
  timestamp: string;
  disclaimer: string;
}

export interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  timestamp: string;
  quickReplies?: string[];
  predictionResult?: PredictResponse;
}

export interface ChatMessageRequest {
  message: string;
  session_id?: string;
  user_id?: string;
  current_step?: string;
  confirmed_symptoms?: string[];
  duration_days?: number;
  candidate_disease?: string;
  pending_followups?: string[];
  current_question_symptom?: string;
}

export interface ChatMessageResponse {
  session_id: string;
  reply: string;
  next_step: string;
  confirmed_symptoms: string[];
  duration_days: number;
  candidate_disease?: string | null;
  pending_followups: string[];
  current_question_symptom?: string | null;
  quick_replies: string[];
  prediction_result?: PredictResponse | null;
}

export interface ConsultationRecord {
  id: string;
  user_id: string;
  age_group: string;
  duration_days: number;
  severity_level: string;
  severity_score: number;
  symptoms: string[];
  primary_prediction: string;
  secondary_prediction?: string | null;
  confidence: number;
  confidence_explanation?: string;
  urgency_recommendation: string;
  consultation_type: string;
  follow_up_status: 'unresolved' | 'in_progress' | 'resolved';
  user_consented: boolean;
  notes?: string;
  created_at: string;
}

export interface DashboardSummary {
  total_consultations: number;
  consultations_today: number;
  consultations_yesterday: number;
  daily_growth_pct: number;
  unique_patients: number;
  follow_up_unresolved: number;
  follow_up_in_progress: number;
  follow_up_resolved: number;
  follow_up_rate_pct: number;
  top_symptoms: {
    id: string;
    name: string;
    count: number;
    percentage: number;
  }[];
  top_conditions: {
    name: string;
    count: number;
    percentage: number;
  }[];
  severity_distribution: {
    Mild: number;
    Moderate: number;
    'Moderate to High': number;
    Severe: number;
  };
  coverage_period: {
    label: string;
    start: string;
    end: string;
  };
  data_source_note: string;
}

export interface DailyAnalyticsItem {
  date: string;
  consultations: number;
  unique_patients: number;
  top_symptom: string;
  top_condition: string;
  growth_from_prev_pct: number;
}

export interface AnalyticsDailyResponse {
  period: string;
  daily_trend: DailyAnalyticsItem[];
  hourly_distribution: {
    hour: number;
    label: string;
    count: number;
  }[];
  day_of_week_distribution: {
    day_index: number;
    day_name: string;
    count: number;
  }[];
  period_comparison: {
    current_period_count: number;
    previous_period_count: number;
    growth_pct: number;
    trend_direction: 'increasing' | 'decreasing' | 'stable';
  };
  data_source_note: string;
}

export type NavTab = 'dashboard' | 'checker' | 'chat' | 'analytics' | 'history' | 'insights';
