import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

function resolveCallStatus(disconnectionReason: string | undefined): string {
  if (!disconnectionReason) return "unknown";
  const reason = disconnectionReason.toLowerCase();
  if (reason.includes("agent_hangup") || reason.includes("user_hangup") || reason.includes("call_ended")) {
    return "answered";
  }
  if (reason.includes("voicemail")) return "voicemail";
  if (reason.includes("no_answer") || reason.includes("ring_timeout")) return "no_answer";
  if (reason.includes("busy")) return "busy";
  if (reason.includes("failed") || reason.includes("error")) return "failed";
  // If the call had a transcript or any duration, it was answered
  return "answered";
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const callId: string | undefined = body.call_id;
    if (!callId) {
      // Return 200 anyway to prevent retries
      return NextResponse.json({ received: true });
    }

    const supabase = createAdminClient();

    // Find the call record
    const { data: callRecord } = await supabase
      .from("calls")
      .select("id, lead_id")
      .eq("retell_call_id", callId)
      .single();

    if (!callRecord) {
      // Call not found in our system, still return 200
      console.error(`Retell webhook: call ${callId} not found in DB`);
      return NextResponse.json({ received: true });
    }

    // Extract data from webhook
    const disconnectionReason: string | undefined = body.disconnection_reason;
    const startTimestamp: number | undefined = body.start_timestamp;
    const endTimestamp: number | undefined = body.end_timestamp;
    const transcript: string | undefined = body.transcript;
    const recordingUrl: string | undefined = body.recording_url;

    // Call analysis data
    const callAnalysis = body.call_analysis ?? {};
    const summary: string | undefined = callAnalysis.call_summary;
    const customAnalysis = callAnalysis.custom_analysis_data ?? {};
    const callOutcome: string | undefined = customAnalysis.call_outcome;
    const leadQualityScore: number | undefined = customAnalysis.lead_quality_score;
    const operationalIntel: string | undefined = customAnalysis.operational_intel;
    const nextActionRequired: string | undefined = customAnalysis.next_action_required;

    // Calculate duration
    let durationSeconds: number | null = null;
    if (startTimestamp && endTimestamp) {
      durationSeconds = Math.round((endTimestamp - startTimestamp) / 1000);
    }

    const callStatus = resolveCallStatus(disconnectionReason);

    // Update call record
    await supabase
      .from("calls")
      .update({
        call_status: callStatus,
        duration_seconds: durationSeconds,
        transcript: transcript ?? null,
        recording_url: recordingUrl ?? null,
        summary: summary ?? null,
        call_outcome: callOutcome ?? null,
        lead_quality_score: leadQualityScore ?? null,
        operational_intel: operationalIntel ?? null,
        next_action_required: nextActionRequired ?? null,
        retell_webhook: body,
      })
      .eq("id", callRecord.id);

    // Update lead status
    const leadUpdate: Record<string, string> = { status: "called" };
    if (callOutcome) {
      leadUpdate.call_outcome = callOutcome;
    }
    await supabase
      .from("leads")
      .update(leadUpdate)
      .eq("id", callRecord.lead_id);

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Retell webhook error:", err);
    // Always return 200 to prevent retries
    return NextResponse.json({ received: true });
  }
}
