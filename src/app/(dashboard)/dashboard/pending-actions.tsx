import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2 } from "lucide-react";
import type { FollowUp } from "@/lib/types";

interface FollowUpWithLead extends FollowUp {
  leads: { company_name: string } | null;
}

export function PendingActions({ followUps }: { followUps: FollowUpWithLead[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Acciones Pendientes</CardTitle>
      </CardHeader>
      <CardContent>
        {followUps.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
            <CheckCircle2 className="mb-2 h-8 w-8" />
            <p className="text-sm">No pending actions</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {followUps.map((fu) => (
              <li
                key={fu.id}
                className="flex items-start gap-3 rounded-md border border-border p-3"
              >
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
  );
}
