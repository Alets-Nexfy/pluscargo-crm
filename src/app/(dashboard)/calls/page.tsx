import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  PhoneCall,
  UserCheck,
  CalendarCheck,
  Star,
  Timer,
} from "lucide-react";
import { CallsClient } from "./calls-client";
import type { CallWithLead, FollowUp } from "@/lib/types";

function formatAvgDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

interface SearchParams {
  page?: string;
  outcome?: string;
}

export default async function CallsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page ?? "1", 10));
  const outcomeFilter = params.outcome ?? "all";
  const CALLS_PER_PAGE = 25;

  const supabase = await createClient();

  // Metrics queries
  const [
    { count: totalCalls },
    { count: contacted },
    { count: meetings },
    { data: scoreData },
    { data: durationData },
  ] = await Promise.all([
    supabase.from("calls").select("*", { count: "exact", head: true }),
    supabase
      .from("calls")
      .select("*", { count: "exact", head: true })
      .eq("call_status", "answered"),
    supabase
      .from("calls")
      .select("*", { count: "exact", head: true })
      .eq("call_outcome", "MEETING_BOOKED"),
    supabase
      .from("calls")
      .select("lead_quality_score")
      .not("lead_quality_score", "is", null),
    supabase
      .from("calls")
      .select("duration_seconds")
      .not("duration_seconds", "is", null),
  ]);

  const avgScore =
    scoreData && scoreData.length > 0
      ? scoreData.reduce((sum, r) => sum + (r.lead_quality_score ?? 0), 0) / scoreData.length
      : 0;
  const avgDuration =
    durationData && durationData.length > 0
      ? durationData.reduce((sum, r) => sum + (r.duration_seconds ?? 0), 0) / durationData.length
      : 0;

  const total = totalCalls ?? 0;

  const kpis = [
    {
      title: "Total Calls",
      value: total.toLocaleString(),
      icon: PhoneCall,
      color: "text-blue-400",
      bgColor: "bg-blue-500/10",
    },
    {
      title: "Contacted",
      value: (contacted ?? 0).toLocaleString(),
      subtitle: total > 0 ? `${Math.round(((contacted ?? 0) / total) * 100)}%` : undefined,
      icon: UserCheck,
      color: "text-emerald-400",
      bgColor: "bg-emerald-500/10",
    },
    {
      title: "Meetings",
      value: (meetings ?? 0).toLocaleString(),
      subtitle: total > 0 ? `${Math.round(((meetings ?? 0) / total) * 100)}% conversion` : undefined,
      icon: CalendarCheck,
      color: "text-green-400",
      bgColor: "bg-green-500/10",
    },
    {
      title: "Avg Score",
      value: avgScore > 0 ? avgScore.toFixed(1) : "0",
      icon: Star,
      color: "text-amber-400",
      bgColor: "bg-amber-500/10",
    },
    {
      title: "Avg Duration",
      value: avgDuration > 0 ? formatAvgDuration(avgDuration) : "0:00",
      icon: Timer,
      color: "text-sky-400",
      bgColor: "bg-sky-500/10",
    },
  ];

  // Calls table query
  const from = (page - 1) * CALLS_PER_PAGE;
  const to = from + CALLS_PER_PAGE - 1;

  let callsQuery = supabase
    .from("calls")
    .select("*, leads(company_name)", { count: "exact" })
    .order("called_at", { ascending: false })
    .range(from, to);

  if (outcomeFilter && outcomeFilter !== "all") {
    callsQuery = callsQuery.eq("call_outcome", outcomeFilter);
  }

  const { data: calls, count: callsCount } = await callsQuery;

  const totalPages = Math.ceil((callsCount ?? 0) / CALLS_PER_PAGE);

  // Follow-ups
  const { data: followUps } = await supabase
    .from("follow_ups")
    .select("*, leads(company_name)")
    .eq("is_completed", false)
    .order("due_date", { ascending: true });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Calls</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          View and manage your call history
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.title}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {kpi.title}
                </CardTitle>
                <div className={`rounded-md p-2 ${kpi.bgColor}`}>
                  <Icon className={`h-4 w-4 ${kpi.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{kpi.value}</div>
                {kpi.subtitle && (
                  <p className="mt-1 text-xs text-muted-foreground">{kpi.subtitle}</p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <CallsClient
        calls={(calls as CallWithLead[]) ?? []}
        totalCount={callsCount ?? 0}
        currentPage={page}
        totalPages={totalPages}
        currentOutcome={outcomeFilter}
        followUps={
          (followUps as (FollowUp & { leads: { company_name: string } | null })[]) ?? []
        }
      />
    </div>
  );
}
