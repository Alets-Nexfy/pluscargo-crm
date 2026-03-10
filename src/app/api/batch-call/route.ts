import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

interface RetellResponse {
  call_id: string;
}

function extractOriginCountry(tradeLanes: string | null): string {
  if (!tradeLanes) return "Asia";
  try {
    const parsed = JSON.parse(tradeLanes);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed[0].from ?? "Asia";
    }
  } catch {
    // trade_lanes might be a plain string like "CN→US"
    const first = tradeLanes.split(",")[0]?.trim();
    const from = first?.split("→")[0]?.trim();
    if (from && from.length > 0) return from;
  }
  return "Asia";
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const leadIds: string[] = body.leadIds;

  if (!Array.isArray(leadIds) || leadIds.length === 0) {
    return NextResponse.json(
      { error: "leadIds array is required" },
      { status: 400 }
    );
  }

  const retellApiKey = process.env.RETELL_API_KEY;
  const retellAgentId = process.env.RETELL_AGENT_ID;
  const retellFromNumber = process.env.RETELL_FROM_NUMBER;

  if (!retellApiKey || !retellAgentId || !retellFromNumber) {
    return NextResponse.json(
      { error: "Retell configuration is missing" },
      { status: 500 }
    );
  }

  const supabase = createAdminClient();
  let queued = 0;
  let failed = 0;
  const errors: string[] = [];

  for (let i = 0; i < leadIds.length; i++) {
    const leadId = leadIds[i];

    try {
      // Fetch lead + enrichment
      const { data: lead, error: leadError } = await supabase
        .from("leads")
        .select("*, enrichments(*)")
        .eq("id", leadId)
        .single();

      if (leadError || !lead) {
        errors.push(`Lead ${leadId}: not found`);
        failed++;
        continue;
      }

      const enrichment = lead.enrichments;
      const phone = enrichment?.phone_primary;

      if (!phone) {
        errors.push(`Lead ${leadId}: no phone number`);
        failed++;
        continue;
      }

      const originCountry = extractOriginCountry(lead.trade_lanes);

      // Call Retell API
      const retellRes = await fetch("https://api.retellai.com/v2/create-phone-call", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${retellApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from_number: retellFromNumber,
          to_number: phone,
          agent_id: retellAgentId,
          retell_llm_dynamic_variables: {
            company_name: lead.company_name,
            origin_country: originCountry,
            dm_name: enrichment?.contact_name || "the logistics manager",
            city: lead.city ?? "",
            state: lead.state ?? "",
          },
          metadata: {
            lead_id: lead.id,
          },
        }),
      });

      if (!retellRes.ok) {
        const retellError = await retellRes.text();
        errors.push(`Lead ${leadId}: Retell error - ${retellError}`);
        failed++;
        continue;
      }

      const retellData: RetellResponse = await retellRes.json();

      // Insert call record
      const currentAttempts = lead.call_attempts ?? 0;
      await supabase.from("calls").insert({
        lead_id: lead.id,
        retell_call_id: retellData.call_id,
        phone_dialed: phone,
        call_status: "queued",
        attempt_number: currentAttempts + 1,
        called_at: new Date().toISOString(),
      });

      // Update lead status
      await supabase
        .from("leads")
        .update({
          status: "calling",
          call_attempts: currentAttempts + 1,
          last_called_at: new Date().toISOString(),
        })
        .eq("id", lead.id);

      queued++;

      // Wait 1 second between calls (skip after last)
      if (i < leadIds.length - 1) {
        await delay(1000);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      errors.push(`Lead ${leadId}: ${message}`);
      failed++;
    }
  }

  return NextResponse.json({ success: true, queued, failed, errors });
}
