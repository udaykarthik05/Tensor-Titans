// ==========================================
// RecallOps Type Definitions
// ==========================================

export type Severity = 'critical' | 'high' | 'medium' | 'low';
export type Environment = 'production' | 'staging' | 'development';
export type IncidentStatus = 'open' | 'investigating' | 'mitigating' | 'resolved' | 'closed';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  team: string | null;
  role: string | null;
  created_at: string;
  updated_at: string;
}

export interface Incident {
  id: string;
  user_id: string;
  title: string;
  service_name: string;
  severity: Severity;
  environment: Environment;
  status: IncidentStatus;
  symptoms: string;
  logs: string | null;
  recent_changes: string | null;
  created_at: string;
  updated_at: string;
}

export interface IncidentMessage {
  id: string;
  incident_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  metadata: MessageMetadata | null;
  created_at: string;
}

export interface MessageMetadata {
  analysis?: IncidentAnalysis;
  memory_recall?: MemoryRecall;
}

export interface IncidentAnalysis {
  likely_root_cause: string;
  similar_past_incidents: SimilarIncident[];
  what_worked_before: string[];
  what_failed_before: string[];
  recommended_next_steps: string[];
  confidence_score: number;
  match_explanation: string;
  patterns_detected: string[];
  signals: string[];
}

export interface SimilarIncident {
  id: string;
  title: string;
  service: string;
  severity: string;
  root_cause: string;
  resolution: string;
  similarity_score: number;
  match_reason: string;
  resolved_at: string;
}

export interface MemoryRecall {
  matched_incidents: MemoryMatch[];
  total_memories_searched: number;
  recall_timestamp: string;
  memory_source: string;
}

export interface MemoryMatch {
  memory_id: string;
  title: string;
  content_preview: string;
  relevance_score: number;
  similarity_explanation: string;
  root_cause: string;
  successful_fixes: string[];
  failed_fixes: string[];
  timestamp: string;
  service: string;
  severity: string;
}

export interface IncidentResolution {
  id: string;
  incident_id: string;
  actual_root_cause: string;
  actions_taken: string;
  successful_fix: string;
  failed_attempts: string | null;
  runbook_used: string | null;
  prevention_steps: string | null;
  lessons_learned: string | null;
  resolved_by: string;
  created_at: string;
}

export interface Postmortem {
  id: string;
  incident_id: string;
  summary: string;
  impact: string;
  root_cause: string;
  timeline: PostmortemTimeline[];
  resolution: string;
  prevention: string;
  lessons_learned: string;
  generated_at: string;
}

export interface PostmortemTimeline {
  time: string;
  event: string;
  action: string;
}

export interface Runbook {
  id: string;
  title: string;
  service_name: string;
  category: string;
  steps: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface MemoryFeedback {
  id: string;
  incident_id: string;
  memory_id: string;
  was_helpful: boolean;
  feedback_text: string | null;
  user_id: string;
  created_at: string;
}

// API Request/Response types
export interface CreateIncidentRequest {
  title: string;
  service_name: string;
  severity: Severity;
  environment: Environment;
  symptoms: string;
  logs?: string;
  recent_changes?: string;
}

export interface AnalyzeIncidentRequest {
  incident_id: string;
  user_message?: string;
}

export interface ResolveIncidentRequest {
  incident_id: string;
  actual_root_cause: string;
  actions_taken: string;
  successful_fix: string;
  failed_attempts?: string;
  runbook_used?: string;
  prevention_steps?: string;
  lessons_learned?: string;
}

export interface GeneratePostmortemRequest {
  incident_id: string;
}

export interface AnalysisResponse {
  message: IncidentMessage;
  analysis: IncidentAnalysis;
  memory_recall: MemoryRecall;
}
