"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { ChevronLeft, ChevronRight, Search, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type { LeadWithEnrichment, LeadStatus } from "@/lib/types";
import { CsvUploader } from "./csv-uploader";
import { LeadDetailDialog } from "./lead-detail-dialog";

const STATUS_OPTIONS: { value: LeadStatus | "all"; label: string }[] = [
  { value: "all", label: "All Statuses" },
  { value: "new", label: "New" },
  { value: "enriching", label: "Enriching" },
  { value: "enriched", label: "Enriched" },
  { value: "ready_to_call", label: "Ready to Call" },
  { value: "calling", label: "Calling" },
  { value: "called", label: "Called" },
  { value: "review", label: "Review" },
  { value: "manual", label: "Manual" },
  { value: "skip", label: "Skip" },
  { value: "blacklist", label: "Blacklist" },
];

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

interface LeadsClientProps {
  leads: LeadWithEnrichment[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  currentStatus: LeadStatus | "all";
  currentSearch: string;
}

export function LeadsClient({
  leads,
  totalCount,
  currentPage,
  totalPages,
  currentStatus,
  currentSearch,
}: LeadsClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [searchInput, setSearchInput] = useState(currentSearch);
  const [selectedLead, setSelectedLead] = useState<LeadWithEnrichment | null>(null);
  const [batchLoading, setBatchLoading] = useState(false);
  const [showCallDialog, setShowCallDialog] = useState(false);
  const [callLoading, setCallLoading] = useState(false);

  function updateParams(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, val] of Object.entries(updates)) {
      if (val && val !== "all" && val !== "") {
        params.set(key, val);
      } else {
        params.delete(key);
      }
    }
    startTransition(() => {
      router.push(`/leads?${params.toString()}`);
    });
  }

  function handleSearch() {
    updateParams({ search: searchInput, page: "1" });
  }

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (selected.size === leads.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(leads.map((l) => l.id)));
    }
  }

  async function batchUpdateStatus(status: LeadStatus) {
    if (selected.size === 0) return;
    setBatchLoading(true);
    const supabase = createClient();
    await supabase
      .from("leads")
      .update({ status })
      .in("id", Array.from(selected));
    setSelected(new Set());
    setBatchLoading(false);
    router.refresh();
  }

  async function handleStartCalling() {
    setCallLoading(true);
    try {
      const res = await fetch("/api/batch-call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadIds: Array.from(selected) }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`${data.queued} calls queued${data.failed > 0 ? `, ${data.failed} failed` : ""}`);
        setSelected(new Set());
      } else {
        toast.error(data.error ?? "Failed to start calls");
      }
    } catch {
      toast.error("Failed to connect to server");
    } finally {
      setCallLoading(false);
      setShowCallDialog(false);
      router.refresh();
    }
  }

  function extractOrigin(tradeLanes: string | null): string {
    if (!tradeLanes) return "—";
    const parts = tradeLanes.split(",");
    return parts[0]?.trim()?.split("→")?.[0]?.trim() ?? parts[0]?.trim() ?? "—";
  }

  return (
    <>
      {/* CSV Uploader */}
      <CsvUploader />

      {/* Batch Actions Bar */}
      {selected.size > 0 && (
        <div className="flex items-center gap-3 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3">
          <span className="text-sm font-medium">
            {selected.size} selected
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => batchUpdateStatus("ready_to_call")}
            disabled={batchLoading}
          >
            {batchLoading && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
            Mark as Ready to Call
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setShowCallDialog(true)}
            disabled={callLoading}
          >
            Start Calling
          </Button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by company..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="pl-9"
          />
        </div>
        <Select
          value={currentStatus}
          onValueChange={(val) => updateParams({ status: val, page: "1" })}
        >
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground">
          {totalCount.toLocaleString()} leads
        </span>
      </div>

      {/* Table */}
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">
                <Checkbox
                  checked={leads.length > 0 && selected.size === leads.length}
                  onCheckedChange={toggleAll}
                />
              </TableHead>
              <TableHead>Empresa</TableHead>
              <TableHead>Ciudad</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Teléfono</TableHead>
              <TableHead>Origen</TableHead>
              <TableHead className="text-right">Imports</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 8 }).map((_, j) => (
                    <TableCell key={j}>
                      <div className="h-4 w-full animate-pulse rounded bg-secondary" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : leads.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                  No leads found
                </TableCell>
              </TableRow>
            ) : (
              leads.map((lead) => (
                <TableRow
                  key={lead.id}
                  className="cursor-pointer hover:bg-secondary/50"
                  onClick={() => setSelectedLead(lead)}
                >
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      checked={selected.has(lead.id)}
                      onCheckedChange={() => toggleSelect(lead.id)}
                    />
                  </TableCell>
                  <TableCell className="font-medium max-w-[200px] truncate">
                    {lead.enrichments?.places_name ?? lead.company_name}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {lead.city ?? "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {lead.state ?? "—"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={statusColors[lead.status] ?? ""}
                    >
                      {lead.status.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {lead.enrichments?.phone_primary ?? "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {extractOrigin(lead.trade_lanes)}
                  </TableCell>
                  <TableCell className="text-right">
                    {lead.import_count ?? "—"}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {currentPage} of {totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => updateParams({ page: String(currentPage - 1) })}
            >
              <ChevronLeft className="mr-1 h-4 w-4" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() => updateParams({ page: String(currentPage + 1) })}
            >
              Next
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Detail Dialog */}
      <LeadDetailDialog
        lead={selectedLead}
        onClose={() => setSelectedLead(null)}
      />

      {/* Call Confirmation Dialog */}
      <AlertDialog open={showCallDialog} onOpenChange={setShowCallDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Start Batch Calling</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to call {selected.size} leads. This will initiate
              real phone calls via AI agent Sophie. Continue?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={callLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleStartCalling} disabled={callLoading}>
              {callLoading ? (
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
    </>
  );
}
