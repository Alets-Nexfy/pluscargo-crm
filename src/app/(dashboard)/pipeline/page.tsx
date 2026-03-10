import { createClient } from "@/lib/supabase/server";
import { PipelineBoard } from "./pipeline-board";
import type { LeadWithEnrichment } from "@/lib/types";

interface PipelineColumn {
  id: string;
  title: string;
  color: string;
  leads: LeadWithEnrichment[];
  count: number;
}

export default async function PipelinePage() {
  const supabase = await createClient();

  // Fetch call outcomes for leads to map them
  const { data: callOutcomes } = await supabase
    .from("calls")
    .select("lead_id, call_outcome, lead_quality_score")
    .order("called_at", { ascending: false });

  // Build a map of lead_id -> latest call outcome
  const outcomeMap = new Map<string, { outcome: string; score: number | null }>();
  if (callOutcomes) {
    for (const c of callOutcomes) {
      if (!outcomeMap.has(c.lead_id)) {
        outcomeMap.set(c.lead_id, { outcome: c.call_outcome ?? "", score: c.lead_quality_score });
      }
    }
  }

  // Fetch leads for status-based columns
  const [readyToCallResult, callingResult] = await Promise.all([
    supabase
      .from("leads")
      .select("*, enrichments!inner(*)", { count: "exact" })
      .eq("status", "enriched")
      .not("enrichments.phone_primary", "is", null)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("leads")
      .select("*, enrichments(*)", { count: "exact" })
      .eq("status", "calling")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  // Fetch leads that have been called (status = 'called') with their enrichments
  const { data: calledLeads } = await supabase
    .from("leads")
    .select("*, enrichments(*)")
    .eq("status", "called");

  // Group called leads by their latest call outcome
  const outcomeGroups: Record<string, LeadWithEnrichment[]> = {
    MEETING_BOOKED: [],
    QUOTE_REQUESTED: [],
    INFO_SENT: [],
    GATEKEEPER_DATA_CAPTURED: [],
    NOT_INTERESTED: [],
    VOICEMAIL_HANGUP: [],
  };

  if (calledLeads) {
    for (const lead of calledLeads as LeadWithEnrichment[]) {
      const callData = outcomeMap.get(lead.id);
      const outcome = callData?.outcome ?? "";
      if (outcome === "MEETING_BOOKED") outcomeGroups.MEETING_BOOKED.push(lead);
      else if (outcome === "QUOTE_REQUESTED") outcomeGroups.QUOTE_REQUESTED.push(lead);
      else if (outcome === "INFO_SENT") outcomeGroups.INFO_SENT.push(lead);
      else if (outcome === "GATEKEEPER_DATA_CAPTURED") outcomeGroups.GATEKEEPER_DATA_CAPTURED.push(lead);
      else if (outcome === "NOT_INTERESTED") outcomeGroups.NOT_INTERESTED.push(lead);
      else if (outcome === "VOICEMAIL" || outcome === "HANGUP") outcomeGroups.VOICEMAIL_HANGUP.push(lead);
    }
  }

  const columns: PipelineColumn[] = [
    {
      id: "ready_to_call",
      title: "Ready to Call",
      color: "border-blue-500",
      leads: (readyToCallResult.data as LeadWithEnrichment[]) ?? [],
      count: readyToCallResult.count ?? 0,
    },
    {
      id: "calling",
      title: "Calling",
      color: "border-amber-500",
      leads: (callingResult.data as LeadWithEnrichment[]) ?? [],
      count: callingResult.count ?? 0,
    },
    {
      id: "meeting_booked",
      title: "Meeting Booked",
      color: "border-green-500",
      leads: outcomeGroups.MEETING_BOOKED.slice(0, 50),
      count: outcomeGroups.MEETING_BOOKED.length,
    },
    {
      id: "quote_requested",
      title: "Quote Requested",
      color: "border-lime-500",
      leads: outcomeGroups.QUOTE_REQUESTED.slice(0, 50),
      count: outcomeGroups.QUOTE_REQUESTED.length,
    },
    {
      id: "info_sent",
      title: "Info Sent",
      color: "border-sky-500",
      leads: outcomeGroups.INFO_SENT.slice(0, 50),
      count: outcomeGroups.INFO_SENT.length,
    },
    {
      id: "gk_data",
      title: "GK Data Captured",
      color: "border-orange-500",
      leads: outcomeGroups.GATEKEEPER_DATA_CAPTURED.slice(0, 50),
      count: outcomeGroups.GATEKEEPER_DATA_CAPTURED.length,
    },
    {
      id: "not_interested",
      title: "Not Interested",
      color: "border-red-500",
      leads: outcomeGroups.NOT_INTERESTED.slice(0, 50),
      count: outcomeGroups.NOT_INTERESTED.length,
    },
    {
      id: "voicemail_retry",
      title: "Voicemail / Retry",
      color: "border-gray-500",
      leads: outcomeGroups.VOICEMAIL_HANGUP.slice(0, 50),
      count: outcomeGroups.VOICEMAIL_HANGUP.length,
    },
  ];

  // Pass outcome map as serializable object
  const scoreMap: Record<string, number | null> = {};
  outcomeMap.forEach((v, k) => { scoreMap[k] = v.score; });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Pipeline</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track your sales pipeline
        </p>
      </div>
      <PipelineBoard columns={columns} scoreMap={scoreMap} />
    </div>
  );
}
