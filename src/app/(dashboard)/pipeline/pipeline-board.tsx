"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Phone, MapPin, Package, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { LeadWithEnrichment } from "@/lib/types";
import { PipelineLeadDialog } from "./pipeline-lead-dialog";

interface PipelineColumn {
  id: string;
  title: string;
  color: string;
  leads: LeadWithEnrichment[];
  count: number;
}

interface Props {
  columns: PipelineColumn[];
  scoreMap: Record<string, number | null>;
}

export function PipelineBoard({ columns, scoreMap }: Props) {
  const router = useRouter();
  const [selectedLead, setSelectedLead] = useState<LeadWithEnrichment | null>(null);
  const [showCallDialog, setShowCallDialog] = useState(false);
  const [calling, setCalling] = useState(false);

  const readyColumn = columns.find((c) => c.id === "ready_to_call");
  const readyLeadIds = readyColumn?.leads.map((l) => l.id) ?? [];

  async function handleConfirmCallAll() {
    setCalling(true);
    try {
      const res = await fetch("/api/batch-call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadIds: readyLeadIds }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`${data.queued} calls queued${data.failed > 0 ? `, ${data.failed} failed` : ""}`);
      } else {
        toast.error(data.error ?? "Failed to start calls");
      }
    } catch {
      toast.error("Failed to connect to server");
    } finally {
      setCalling(false);
      setShowCallDialog(false);
      router.refresh();
    }
  }

  return (
    <>
      {/* Desktop: horizontal scroll board */}
      <div className="hidden md:flex gap-4 overflow-x-auto pb-4 -mx-6 px-6">
        {columns.map((col) => (
          <div
            key={col.id}
            className={`flex flex-col min-w-[280px] w-[280px] shrink-0 rounded-lg border-t-2 ${col.color} bg-card`}
          >
            {/* Column Header */}
            <div className="flex items-center justify-between px-3 py-3 border-b border-border">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold">{col.title}</h3>
                <Badge variant="secondary" className="text-xs px-1.5 py-0">
                  {col.count}
                </Badge>
              </div>
              {col.id === "ready_to_call" && col.count > 0 && (
                <Button size="sm" className="h-7 text-xs" onClick={() => setShowCallDialog(true)}>
                  Call All
                </Button>
              )}
            </div>

            {/* Cards */}
            <div className="flex-1 overflow-y-auto max-h-[calc(100vh-220px)] p-2 space-y-2">
              {col.leads.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-6">
                  No leads
                </p>
              ) : (
                col.leads.map((lead) => (
                  <PipelineCard
                    key={lead.id}
                    lead={lead}
                    columnColor={col.color}
                    score={scoreMap[lead.id] ?? null}
                    onClick={() => setSelectedLead(lead)}
                  />
                ))
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Mobile: vertical list */}
      <div className="md:hidden space-y-6">
        {columns.map((col) => (
          <div key={col.id}>
            <div className="flex items-center gap-2 mb-2">
              <div className={`w-2 h-2 rounded-full ${col.color.replace("border-", "bg-")}`} />
              <h3 className="text-sm font-semibold">{col.title}</h3>
              <Badge variant="secondary" className="text-xs px-1.5 py-0">
                {col.count}
              </Badge>
              {col.id === "ready_to_call" && col.count > 0 && (
                <Button size="sm" className="h-7 text-xs ml-auto" onClick={() => setShowCallDialog(true)}>
                  Call All
                </Button>
              )}
            </div>
            <div className="space-y-2">
              {col.leads.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4 bg-card rounded-lg">
                  No leads
                </p>
              ) : (
                col.leads.map((lead) => (
                  <PipelineCard
                    key={lead.id}
                    lead={lead}
                    columnColor={col.color}
                    score={scoreMap[lead.id] ?? null}
                    onClick={() => setSelectedLead(lead)}
                  />
                ))
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Call All Confirmation Dialog */}
      <AlertDialog open={showCallDialog} onOpenChange={setShowCallDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Start Batch Calling</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to call {readyLeadIds.length} leads. This will initiate
              real phone calls via AI agent Sophie. Continue?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={calling}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmCallAll} disabled={calling}>
              {calling ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Queuing calls...
                </>
              ) : (
                "Start Calling"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <PipelineLeadDialog
        lead={selectedLead}
        onClose={() => setSelectedLead(null)}
      />
    </>
  );
}

function PipelineCard({
  lead,
  columnColor,
  score,
  onClick,
}: {
  lead: LeadWithEnrichment;
  columnColor: string;
  score: number | null;
  onClick: () => void;
}) {
  const enrichment = lead.enrichments;
  const borderColor = columnColor.replace("border-", "border-l-");

  return (
    <div
      onClick={onClick}
      className={`rounded-md bg-[#1A1A2E] border border-border/50 ${borderColor} border-l-[3px] p-3 cursor-pointer hover:bg-[#1E1E35] transition-colors`}
    >
      <p className="text-sm font-medium truncate">
        {enrichment?.places_name ?? lead.company_name}
      </p>
      <div className="flex items-center gap-1 mt-1">
        <MapPin className="h-3 w-3 text-muted-foreground shrink-0" />
        <p className="text-xs text-muted-foreground truncate">
          {[lead.city, lead.state].filter(Boolean).join(", ") || "—"}
        </p>
      </div>
      {enrichment?.phone_primary && (
        <div className="flex items-center gap-1 mt-1">
          <Phone className="h-3 w-3 text-muted-foreground shrink-0" />
          <p className="text-xs text-muted-foreground">{enrichment.phone_primary}</p>
        </div>
      )}
      <div className="flex items-center gap-2 mt-2">
        {lead.import_count != null && (
          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-5">
            <Package className="h-2.5 w-2.5 mr-1" />
            {lead.import_count}
          </Badge>
        )}
        {score != null && (
          <Badge
            variant="outline"
            className={`text-[10px] px-1.5 py-0 h-5 ${
              score >= 7
                ? "bg-green-500/15 text-green-400 border-green-500/30"
                : score >= 4
                  ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
                  : "bg-red-500/15 text-red-400 border-red-500/30"
            }`}
          >
            Score: {score}
          </Badge>
        )}
      </div>
    </div>
  );
}
