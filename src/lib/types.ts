export interface Lead {
  id: string;
  company_name: string;
  raw_names: string | null;
  importer_address: string | null;
  street: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  lead_type: string | null;
  import_count: number | null;
  trade_lanes: string | null;
  top_shippers: string | null;
  total_weight_kg: number | null;
  date_first_import: string | null;
  date_last_import: string | null;
  notify_party: string | null;
  status: LeadStatus;
  call_attempts: number;
  last_called_at: string | null;
  created_at: string;
  updated_at: string;
}

export type LeadStatus =
  | "new"
  | "enriching"
  | "enriched"
  | "ready_to_call"
  | "calling"
  | "called"
  | "review"
  | "manual"
  | "skip"
  | "blacklist";

export interface Enrichment {
  id: string;
  lead_id: string;
  source: string | null;
  places_name: string | null;
  places_address: string | null;
  places_phone: string | null;
  places_website: string | null;
  places_rating: number | null;
  places_match_score: number | null;
  phone_primary: string | null;
  phone_primary_source: string | null;
  phone_confidence: number | null;
  email_primary: string | null;
  contact_name: string | null;
}

export interface Call {
  id: string;
  lead_id: string;
  retell_call_id: string | null;
  phone_dialed: string | null;
  call_status: string | null;
  duration_seconds: number | null;
  transcript: string | null;
  recording_url: string | null;
  call_outcome: string | null;
  lead_quality_score: number | null;
  summary: string | null;
  operational_intel: string | null;
  next_action_required: string | null;
  attempt_number: number | null;
  retell_webhook: Record<string, unknown> | null;
  called_at: string;
}

export interface FollowUp {
  id: string;
  lead_id: string;
  type: string | null;
  note: string | null;
  due_date: string | null;
  is_completed: boolean;
  created_at: string;
}

export interface LeadWithEnrichment extends Lead {
  enrichments: Enrichment | null;
}

export interface CallWithLead extends Call {
  leads: Pick<Lead, "company_name"> | null;
}
