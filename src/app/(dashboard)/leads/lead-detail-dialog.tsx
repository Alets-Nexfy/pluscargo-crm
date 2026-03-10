"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, ExternalLink, Phone, Mail, MapPin, Star } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { LeadWithEnrichment } from "@/lib/types";

const statusColors: Record<string, string> = {
  new: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  enriching: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
  enriched: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  ready_to_call: "bg-lime-500/15 text-lime-400 border-lime-500/30",
  calling: "bg-violet-500/15 text-violet-400 border-violet-500/30",
  called: "bg-purple-500/15 text-purple-400 border-purple-500/30",
  review: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  manual: "bg-red-500/15 text-red-400 border-red-500/30",
  skip: "bg-gray-500/15 text-gray-400 border-gray-500/30",
  blacklist: "bg-red-800/15 text-red-500 border-red-800/30",
};

interface Props {
  lead: LeadWithEnrichment | null;
  onClose: () => void;
}

export function LeadDetailDialog({ lead, onClose }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function markReadyToCall() {
    if (!lead) return;
    setLoading(true);
    const supabase = createClient();
    await supabase.from("leads").update({ status: "ready_to_call" }).eq("id", lead.id);
    setLoading(false);
    onClose();
    router.refresh();
  }

  if (!lead) return null;

  const enrichment = lead.enrichments;

  return (
    <Dialog open={!!lead} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <DialogTitle className="text-xl">
              {enrichment?.places_name ?? lead.company_name}
            </DialogTitle>
            <Badge
              variant="outline"
              className={statusColors[lead.status] ?? ""}
            >
              {lead.status.replace("_", " ")}
            </Badge>
          </div>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 mt-4">
          {/* Company Info */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              Company Info
            </h3>
            <InfoRow icon={MapPin} label="Address">
              {lead.street && <span>{lead.street}</span>}
              <span>
                {[lead.city, lead.state, lead.zip].filter(Boolean).join(", ")}
              </span>
            </InfoRow>
            <InfoItem label="Lead Type" value={lead.lead_type} />
            <InfoItem label="Importaciones" value={lead.import_count?.toLocaleString()} />
            <InfoItem
              label="Total Weight"
              value={lead.total_weight_kg ? `${lead.total_weight_kg.toLocaleString()} kg` : null}
            />
            <InfoItem label="Trade Lanes" value={lead.trade_lanes} />
            <InfoItem label="Top Shippers" value={lead.top_shippers} />
            <InfoItem
              label="First Import"
              value={lead.date_first_import ? new Date(lead.date_first_import).toLocaleDateString() : null}
            />
            <InfoItem
              label="Last Import"
              value={lead.date_last_import ? new Date(lead.date_last_import).toLocaleDateString() : null}
            />
          </div>

          {/* Enrichment Info */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              Enrichment Data
            </h3>
            {enrichment ? (
              <>
                <InfoRow icon={Phone} label="Phone">
                  <span>{enrichment.phone_primary ?? "—"}</span>
                  {enrichment.phone_primary_source && (
                    <span className="text-xs text-muted-foreground">
                      via {enrichment.phone_primary_source}
                    </span>
                  )}
                  {enrichment.phone_confidence != null && (
                    <span className="text-xs text-muted-foreground">
                      ({Math.round(enrichment.phone_confidence * 100)}% confidence)
                    </span>
                  )}
                </InfoRow>
                <InfoRow icon={Mail} label="Email">
                  <span>{enrichment.email_primary ?? "—"}</span>
                </InfoRow>
                <InfoItem label="Contact Name" value={enrichment.contact_name} />
                {enrichment.places_website && (
                  <div className="flex items-center gap-2">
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
                  <div className="flex items-center gap-2">
                    <Star className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                    <span className="text-sm">
                      {enrichment.places_rating} rating
                    </span>
                    {enrichment.places_match_score != null && (
                      <span className="text-xs text-muted-foreground">
                        (match: {Math.round(enrichment.places_match_score * 100)}%)
                      </span>
                    )}
                  </div>
                )}
                <InfoItem label="Source" value={enrichment.source} />
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                No enrichment data available
              </p>
            )}
          </div>
        </div>

        {/* Actions */}
        {lead.status !== "ready_to_call" && lead.status !== "called" && (
          <div className="mt-6 flex justify-end">
            <Button onClick={markReadyToCall} disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Mark as Ready to Call
            </Button>
          </div>
        )}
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

function InfoRow({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-0.5">
        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
      <div className="text-sm flex flex-col">{children}</div>
    </div>
  );
}
