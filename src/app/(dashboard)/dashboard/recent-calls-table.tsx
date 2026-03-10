import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PhoneOff } from "lucide-react";
import type { CallWithLead } from "@/lib/types";

const outcomeColors: Record<string, string> = {
  MEETING_BOOKED: "bg-green-500/15 text-green-400 border-green-500/30",
  CALLBACK: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  NOT_INTERESTED: "bg-red-500/15 text-red-400 border-red-500/30",
  NO_ANSWER: "bg-gray-500/15 text-gray-400 border-gray-500/30",
  VOICEMAIL: "bg-purple-500/15 text-purple-400 border-purple-500/30",
};

export function RecentCallsTable({ calls }: { calls: CallWithLead[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Últimas Llamadas</CardTitle>
      </CardHeader>
      <CardContent>
        {calls.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
            <PhoneOff className="mb-2 h-8 w-8" />
            <p className="text-sm">No calls yet</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Empresa</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead>Outcome</TableHead>
                <TableHead className="text-right">Score</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {calls.map((call) => (
                <TableRow key={call.id}>
                  <TableCell className="font-medium">
                    {call.leads?.company_name ?? "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(call.called_at).toLocaleDateString("es-AR", {
                      day: "2-digit",
                      month: "short",
                    })}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={outcomeColors[call.call_outcome ?? ""] ?? ""}
                    >
                      {call.call_outcome ?? "—"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {call.lead_quality_score ?? "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
