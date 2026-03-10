"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { CallWithLead } from "@/lib/types";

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
  call: CallWithLead | null;
  onClose: () => void;
}

export function CallDetailDialog({ call, onClose }: Props) {
  const router = useRouter();
  const [markingDone, setMarkingDone] = useState(false);

  async function markActionComplete() {
    if (!call) return;
    setMarkingDone(true);
    const supabase = createClient();
    await supabase
      .from("follow_ups")
      .update({ is_completed: true })
      .eq("lead_id", call.lead_id)
      .eq("is_completed", false);
    setMarkingDone(false);
    router.refresh();
  }

  if (!call) return null;

  return (
    <Dialog open={!!call} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <DialogTitle className="text-xl">
              {call.leads?.company_name ?? "Unknown"}
            </DialogTitle>
            <span className="text-sm text-muted-foreground">
              {new Date(call.called_at).toLocaleDateString("es-AR", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
        </DialogHeader>

        <div className="mt-4 space-y-6">
          {/* Summary */}
          {call.summary && (
            <Section title="Summary">
              <p className="text-sm">{call.summary}</p>
            </Section>
          )}

          {/* Outcome + Score */}
          <Section title="Outcome">
            <div className="flex items-center gap-4">
              {call.call_outcome && (
                <Badge
                  variant="outline"
                  className={`text-sm px-3 py-1 ${outcomeColors[call.call_outcome] ?? ""}`}
                >
                  {call.call_outcome.replace(/_/g, " ")}
                </Badge>
              )}
              {call.lead_quality_score != null && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Quality Score:</span>
                  <span
                    className={`text-lg font-bold ${
                      call.lead_quality_score >= 7
                        ? "text-green-400"
                        : call.lead_quality_score >= 4
                          ? "text-amber-400"
                          : "text-red-400"
                    }`}
                  >
                    {call.lead_quality_score}/10
                  </span>
                </div>
              )}
              <span className="text-sm text-muted-foreground">
                Duration: {formatDuration(call.duration_seconds)}
              </span>
            </div>
          </Section>

          {/* Operational Intel */}
          {call.operational_intel && (
            <Section title="Operational Intel">
              <p className="text-sm">{call.operational_intel}</p>
            </Section>
          )}

          {/* Next Action */}
          {call.next_action_required && (
            <Section title="Next Action">
              <div className="flex items-start gap-3">
                <p className="text-sm flex-1">{call.next_action_required}</p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={markActionComplete}
                  disabled={markingDone}
                >
                  {markingDone ? (
                    <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                  ) : (
                    <CheckCircle2 className="mr-1 h-3 w-3" />
                  )}
                  Done
                </Button>
              </div>
            </Section>
          )}

          {/* Audio */}
          {call.recording_url && (
            <Section title="Audio">
              <audio controls className="w-full" src={call.recording_url}>
                Your browser does not support audio playback.
              </audio>
            </Section>
          )}

          {/* Transcript */}
          {call.transcript && (
            <Section title="Transcript">
              <div className="max-h-60 overflow-y-auto rounded-md bg-secondary p-3">
                <p className="text-sm whitespace-pre-wrap">{call.transcript}</p>
              </div>
            </Section>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
        {title}
      </h3>
      {children}
    </div>
  );
}
