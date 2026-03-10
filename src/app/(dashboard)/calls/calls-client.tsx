"use client";

import { useState, useTransition, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  PhoneOff,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { CallWithLead, FollowUp } from "@/lib/types";
import { CallDetailDialog } from "./call-detail-dialog";

const OUTCOME_OPTIONS = [
  { value: "all", label: "All Outcomes" },
  { value: "MEETING_BOOKED", label: "Meeting Booked" },
  { value: "QUOTE_REQUESTED", label: "Quote Requested" },
  { value: "INFO_SENT", label: "Info Sent" },
  { value: "GATEKEEPER_DATA_CAPTURED", label: "GK Data Captured" },
  { value: "NOT_INTERESTED", label: "Not Interested" },
  { value: "VOICEMAIL", label: "Voicemail" },
  { value: "HANGUP", label: "Hangup" },
  { value: "GATEKEEPER_BLOCK", label: "GK Block" },
];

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

interface FollowUpWithLead extends FollowUp {
  leads: { company_name: string } | null;
}

interface Props {
  calls: CallWithLead[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  currentOutcome: string;
  followUps: FollowUpWithLead[];
}

export function CallsClient({
  calls,
  totalCount,
  currentPage,
  totalPages,
  currentOutcome,
  followUps: initialFollowUps,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [selectedCall, setSelectedCall] = useState<CallWithLead | null>(null);
  const [followUps, setFollowUps] = useState(initialFollowUps);
  const [completingId, setCompletingId] = useState<string | null>(null);

  // Audio player state
  const [playingCallId, setPlayingCallId] = useState<string | null>(null);
  const [playingCompany, setPlayingCompany] = useState("");
  const audioRef = useRef<HTMLAudioElement>(null);

  function updateParams(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, val] of Object.entries(updates)) {
      if (val && val !== "all") {
        params.set(key, val);
      } else {
        params.delete(key);
      }
    }
    startTransition(() => {
      router.push(`/calls?${params.toString()}`);
    });
  }

  function handlePlay(call: CallWithLead) {
    if (!call.recording_url) return;

    if (playingCallId === call.id) {
      // Toggle pause/play
      if (audioRef.current?.paused) {
        audioRef.current.play();
      } else {
        audioRef.current?.pause();
      }
      return;
    }

    setPlayingCallId(call.id);
    setPlayingCompany(call.leads?.company_name ?? "Unknown");
    // Audio element will autoplay via useEffect-like behavior
    setTimeout(() => {
      audioRef.current?.play();
    }, 100);
  }

  async function completeFollowUp(id: string) {
    setCompletingId(id);
    const supabase = createClient();
    await supabase.from("follow_ups").update({ is_completed: true }).eq("id", id);
    setFollowUps((prev) => prev.filter((fu) => fu.id !== id));
    setCompletingId(null);
  }

  return (
    <>
      {/* Filters */}
      <div className="flex items-center gap-3">
        <Select
          value={currentOutcome}
          onValueChange={(val) => updateParams({ outcome: val, page: "1" })}
        >
          <SelectTrigger className="w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {OUTCOME_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground">
          {totalCount.toLocaleString()} calls
        </span>
      </div>

      {/* Calls Table */}
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Empresa</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Duración</TableHead>
              <TableHead>Outcome</TableHead>
              <TableHead>Score</TableHead>
              <TableHead className="hidden lg:table-cell">Resumen</TableHead>
              <TableHead className="w-12">Audio</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 7 }).map((_, j) => (
                    <TableCell key={j}>
                      <div className="h-4 w-full animate-pulse rounded bg-secondary" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : calls.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12">
                  <PhoneOff className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    No calls recorded yet. Start calling from the Pipeline page.
                  </p>
                </TableCell>
              </TableRow>
            ) : (
              calls.map((call) => (
                <TableRow
                  key={call.id}
                  className="cursor-pointer hover:bg-secondary/50"
                  onClick={() => setSelectedCall(call)}
                >
                  <TableCell className="font-medium max-w-[160px] truncate">
                    {call.leads?.company_name ?? "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground whitespace-nowrap">
                    {new Date(call.called_at).toLocaleDateString("es-AR", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDuration(call.duration_seconds)}
                  </TableCell>
                  <TableCell>
                    {call.call_outcome ? (
                      <Badge
                        variant="outline"
                        className={`text-xs ${outcomeColors[call.call_outcome] ?? ""}`}
                      >
                        {call.call_outcome.replace(/_/g, " ")}
                      </Badge>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>
                    {call.lead_quality_score != null ? (
                      <span
                        className={`text-sm font-medium ${
                          call.lead_quality_score >= 7
                            ? "text-green-400"
                            : call.lead_quality_score >= 4
                              ? "text-amber-400"
                              : "text-red-400"
                        }`}
                      >
                        {call.lead_quality_score}
                      </span>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell max-w-[200px] truncate text-muted-foreground text-xs">
                    {call.summary ?? "—"}
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    {call.recording_url ? (
                      <button
                        onClick={() => handlePlay(call)}
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                      >
                        {playingCallId === call.id ? (
                          <Pause className="h-4 w-4" />
                        ) : (
                          <Play className="h-4 w-4" />
                        )}
                      </button>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Mini Audio Player */}
      {playingCallId && (
        <div className="sticky bottom-0 rounded-lg border bg-card p-3 flex items-center gap-3">
          <button
            onClick={() => {
              if (audioRef.current?.paused) {
                audioRef.current.play();
              } else {
                audioRef.current?.pause();
              }
            }}
            className="rounded-full bg-primary p-2 text-primary-foreground hover:bg-primary/90 transition-colors shrink-0"
          >
            <Play className="h-4 w-4" />
          </button>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{playingCompany}</p>
            <audio
              ref={audioRef}
              src={calls.find((c) => c.id === playingCallId)?.recording_url ?? undefined}
              controls
              className="w-full h-8 mt-1"
              onEnded={() => setPlayingCallId(null)}
            />
          </div>
          <button
            onClick={() => {
              audioRef.current?.pause();
              setPlayingCallId(null);
            }}
            className="text-muted-foreground hover:text-foreground text-xs shrink-0"
          >
            Close
          </button>
        </div>
      )}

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

      {/* Follow-ups Panel */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Pending Actions</CardTitle>
        </CardHeader>
        <CardContent>
          {followUps.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-6 text-muted-foreground">
              <CheckCircle2 className="mb-2 h-8 w-8" />
              <p className="text-sm">All caught up! No pending actions.</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {followUps.map((fu) => (
                <li
                  key={fu.id}
                  className="flex items-center gap-3 rounded-md border border-border p-3"
                >
                  <div onClick={(e) => e.stopPropagation()}>
                    {completingId === fu.id ? (
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    ) : (
                      <Checkbox
                        checked={false}
                        onCheckedChange={() => completeFollowUp(fu.id)}
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {fu.leads?.company_name ?? "Unknown"}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {fu.note ?? fu.type ?? "Follow up"}
                    </p>
                  </div>
                  {fu.due_date && (
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(fu.due_date).toLocaleDateString("es-AR", {
                        day: "2-digit",
                        month: "short",
                      })}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Call Detail Dialog */}
      <CallDetailDialog
        call={selectedCall}
        onClose={() => setSelectedCall(null)}
      />
    </>
  );
}
