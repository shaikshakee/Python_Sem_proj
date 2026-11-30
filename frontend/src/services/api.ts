import {
  SymptomInfo,
  ConditionInfo,
  PredictRequest,
  PredictResponse,
  ChatMessageRequest,
  ChatMessageResponse,
  DashboardSummary,
  AnalyticsDailyResponse,
  ConsultationRecord
} from '../types';

const RAW_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) || '';
const API_BASE = RAW_BASE_URL ? `${RAW_BASE_URL.replace(/\/$/, '')}/api` : '/api';

export async function fetchHealth() {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error('Failed to fetch system health');
  return res.json();
}

export async function fetchSymptoms(): Promise<SymptomInfo[]> {
  const res = await fetch(`${API_BASE}/symptoms`);
  if (!res.ok) throw new Error('Failed to load symptoms taxonomy');
  return res.json();
}

export async function fetchConditions(): Promise<ConditionInfo[]> {
  const res = await fetch(`${API_BASE}/conditions`);
  if (!res.ok) throw new Error('Failed to load conditions dictionary');
  return res.json();
}

export async function submitPrediction(data: PredictRequest): Promise<PredictResponse> {
  const res = await fetch(`${API_BASE}/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ detail: 'Prediction request failed' }));
    throw new Error(errorData.detail || 'Prediction request failed');
  }
  return res.json();
}

export async function sendChatMessage(data: ChatMessageRequest): Promise<ChatMessageResponse> {
  const res = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ detail: 'Chat request failed' }));
    throw new Error(errorData.detail || 'Chat request failed');
  }
  return res.json();
}

export async function fetchDashboardSummary(period: string = '30d'): Promise<DashboardSummary> {
  const res = await fetch(`${API_BASE}/dashboard/summary?period=${period}`);
  if (!res.ok) throw new Error('Failed to load dashboard summary');
  return res.json();
}

export async function fetchDailyAnalytics(period: string = '30d'): Promise<AnalyticsDailyResponse> {
  const res = await fetch(`${API_BASE}/analytics/daily?period=${period}`);
  if (!res.ok) throw new Error('Failed to load daily analytics');
  return res.json();
}

export async function fetchConsultations(params: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  condition?: string;
  symptom?: string;
  sort_by?: string;
  sort_order?: string;
}): Promise<{
  page: number;
  limit: number;
  total: number;
  total_pages: number;
  items: ConsultationRecord[];
}> {
  const query = new URLSearchParams();
  if (params.page) query.append('page', params.page.toString());
  if (params.limit) query.append('limit', params.limit.toString());
  if (params.search) query.append('search', params.search);
  if (params.status && params.status !== 'all') query.append('status', params.status);
  if (params.condition && params.condition !== 'all') query.append('condition', params.condition);
  if (params.symptom && params.symptom !== 'all') query.append('symptom', params.symptom);
  if (params.sort_by) query.append('sort_by', params.sort_by);
  if (params.sort_order) query.append('sort_order', params.sort_order);

  const res = await fetch(`${API_BASE}/consultations?${query.toString()}`);
  if (!res.ok) throw new Error('Failed to load consultations history');
  return res.json();
}

export async function updateConsultationStatus(
  id: string,
  data: { follow_up_status: string; notes?: string }
): Promise<ConsultationRecord> {
  const res = await fetch(`${API_BASE}/consultations/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update consultation status');
  return res.json();
}

export function getExportCsvUrl(): string {
  return `${API_BASE}/consultations/export`;
}

