"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Phone, Mail, MapPin, ExternalLink, Star, Clock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { LeadWithEnrichment, Call } from "@/lib/types";

const outcomeColors: Record<string, string> = {
  MEETING_BOOKED: "bg-green-500/15 text-green-400 border-green-500/30",
  QUOTE_REQUESTED: "bg-lime-500/15 text-lime-400 border-lime-500/30",
  INFO_SENT: "bg-sky-500/15 text-sky-400 border-sky-500/30",
  GATEKEEPER_DATA_CAPTURED: "bg-orange-500/15 text-orange-400 border-orange-500/30",
  NOT_INTERESTED: "bg-red-500/15 text-red-400 border-red-500/30",
  VOICEMAIL: "bg-gray-500/15 text-gray-400 border-gray-500/30",
  HANGUP: "bg-gray-600/15 text-gray-500 border-gray-600/30",
  GATEKEEPER_BLOCK: "bg-red-800/15 text-red-500 border-red-800/30",
};

function formatDuration(seconds: number | null): string {
  if (seconds == null) return "—";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

interface Props {
  lead: LeadWithEnrichment | null;
  onClose: () => void;
}

export function PipelineLeadDialog({ lead, onClose }: Props) {
  const [calls, setCalls] = useState<Call[]>([]);
  const [loadingCalls, setLoadingCalls] = useState(false);

  useEffect(() => {
    if (!lead) {
      setCalls([]);
      return;
    }
    setLoadingCalls(true);
    const supabase = createClient();
    supabase
      .from("calls")
      .select("*")
      .eq("lead_id", lead.id)
      .order("called_at", { ascending: false })
      .then(({ data }) => {
        setCalls((data as Call[]) ?? []);
        setLoadingCalls(false);
      });
  }, [lead]);

  if (!lead) return null;
  const enrichment = lead.enrichments;

  return (
    <Dialog open={!!lead} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">
            {enrichment?.places_name ?? lead.company_name}
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 mt-4">
          {/* Company Info */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Company Info
            </h3>
            <div className="flex items-start gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
              <p className="text-sm">
                {[lead.street, lead.city, lead.state, lead.zip].filter(Boolean).join(", ") || "—"}
              </p>
            </div>
            <InfoItem label="Lead Type" value={lead.lead_type} />
            <InfoItem label="Importaciones" value={lead.import_count?.toLocaleString()} />
            <InfoItem label="Trade Lanes" value={lead.trade_lanes} />
            <InfoItem label="Top Shippers" value={lead.top_shippers} />
          </div>

          {/* Enrichment Info */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Enrichment Data
            </h3>
            {enrichment ? (
              <>
                <div className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="text-sm">{enrichment.phone_primary ?? "—"}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="text-sm">{enrichment.email_primary ?? "—"}</span>
                </div>
                {enrichment.places_website && (
                  <div className="flex items-center gap-1.5">
                    <ExternalLink className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <a
                      href={enrichment.places_website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-primary hover:underline truncate"
                    >
                      {enrichment.places_website}
                    </a>
                  </div>
                )}
                {enrichment.places_rating != null && (
                  <div className="flex items-center gap-1.5">
                    <Star className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                    <span className="text-sm">{enrichment.places_rating} rating</span>
                  </div>
                )}
                <InfoItem label="Contact" value={enrichment.contact_name} />
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No enrichment data</p>
            )}
          </div>
        </div>

        {/* Call History */}
        <div className="mt-6 space-y-3">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Call History
          </h3>
          {loadingCalls ? (
            <div className="space-y-2">
              {[1, 2].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : calls.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              No call history yet
            </p>
          ) : (
            <div className="space-y-2">
              {calls.map((call) => (
                <div
                  key={call.id}
                  className="rounded-md border border-border p-3 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        {new Date(call.called_at).toLocaleDateString("es-AR", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {formatDuration(call.duration_seconds)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {call.call_outcome && (
                        <Badge
                          variant="outline"
                          className={`text-xs ${outcomeColors[call.call_outcome] ?? ""}`}
                        >
                          {call.call_outcome.replace(/_/g, " ")}
                        </Badge>
                      )}
                      {call.lead_quality_score != null && (
                        <Badge
                          variant="outline"
                          className={`text-xs ${
                            call.lead_quality_score >= 7
                              ? "bg-green-500/15 text-green-400 border-green-500/30"
                              : call.lead_quality_score >= 4
                                ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
                                : "bg-red-500/15 text-red-400 border-red-500/30"
                          }`}
                        >
                          Score: {call.lead_quality_score}
                        </Badge>
                      )}
                    </div>
                  </div>
                  {call.summary && (
                    <p className="text-xs text-muted-foreground">{call.summary}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function InfoItem({ label, value }: { label: string; value: string | number | null | undefined }) {
  return (
    <div>
      <span className="text-xs text-muted-foreground">{label}</span>
      <p className="text-sm">{value ?? "—"}</p>
    </div>
  );
}
