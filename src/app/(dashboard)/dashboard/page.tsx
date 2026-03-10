import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Users,
  Phone,
  PhoneCall,
  CalendarCheck,
  Signal,
} from "lucide-react";
import { RecentCallsTable } from "./recent-calls-table";
import { PendingActions } from "./pending-actions";
import type { CallWithLead, FollowUp } from "@/lib/types";

interface KPI {
  title: string;
  value: number;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  bgColor: string;
}

export default async function DashboardPage() {
  const supabase = await createClient();

  const [
    { count: totalLeads },
    { count: withPhone },
    { count: readyToCall },
    { count: totalCalls },
    { count: meetingsBooked },
    { data: recentCalls },
    { data: pendingFollowUps },
  ] = await Promise.all([
    supabase.from("leads").select("*", { count: "exact", head: true }),
    supabase
      .from("enrichments")
      .select("*", { count: "exact", head: true })
      .not("phone_primary", "is", null),
    supabase
      .from("leads")
      .select("*", { count: "exact", head: true })
      .eq("status", "enriched"),
    supabase.from("calls").select("*", { count: "exact", head: true }),
    supabase
      .from("calls")
      .select("*", { count: "exact", head: true })
      .eq("call_outcome", "MEETING_BOOKED"),
    supabase
      .from("calls")
      .select("*, leads(company_name)")
      .order("called_at", { ascending: false })
      .limit(5),
    supabase
      .from("follow_ups")
      .select("*, leads(company_name)")
      .eq("is_completed", false)
      .order("due_date", { ascending: true })
      .limit(5),
  ]);

  const total = totalLeads ?? 0;
  const phones = withPhone ?? 0;
  const ready = readyToCall ?? 0;
  const calls = totalCalls ?? 0;
  const meetings = meetingsBooked ?? 0;

  const kpis: KPI[] = [
    {
      title: "Total Leads",
      value: total,
      subtitle: "Imported leads",
      icon: Users,
      color: "text-blue-400",
      bgColor: "bg-blue-500/10",
    },
    {
      title: "Con Teléfono",
      value: phones,
      subtitle: total > 0 ? `${Math.round((phones / total) * 100)}% del total` : "—",
      icon: Phone,
      color: "text-emerald-400",
      bgColor: "bg-emerald-500/10",
    },
    {
      title: "Ready to Call",
      value: ready,
      subtitle: phones > 0 ? `${Math.round((ready / phones) * 100)}% de enriched` : "—",
      icon: Signal,
      color: "text-amber-400",
      bgColor: "bg-amber-500/10",
    },
    {
      title: "Llamadas",
      value: calls,
      subtitle: ready > 0 ? `${Math.round((calls / ready) * 100)}% llamados` : "—",
      icon: PhoneCall,
      color: "text-sky-400",
      bgColor: "bg-sky-500/10",
    },
    {
      title: "Meetings",
      value: meetings,
      subtitle: calls > 0 ? `${Math.round((meetings / calls) * 100)}% conversion` : "—",
      icon: CalendarCheck,
      color: "text-green-400",
      bgColor: "bg-green-500/10",
    },
  ];

  // Pipeline funnel data
  const funnelSteps = [
    { label: "Total", value: total, color: "bg-blue-500" },
    { label: "Con Teléfono", value: phones, color: "bg-emerald-500" },
    { label: "Ready to Call", value: ready, color: "bg-amber-500" },
    { label: "Llamadas", value: calls, color: "bg-sky-500" },
    { label: "Meetings", value: meetings, color: "bg-green-500" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Overview of your freight forwarding operations
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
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
                <div className="text-3xl font-bold">{kpi.value.toLocaleString()}</div>
                <p className="mt-1 text-xs text-muted-foreground">{kpi.subtitle}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Pipeline Funnel */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Pipeline Funnel</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {funnelSteps.map((step) => {
              const percentage = total > 0 ? (step.value / total) * 100 : 0;
              return (
                <div key={step.label} className="flex items-center gap-4">
                  <span className="w-28 text-sm text-muted-foreground shrink-0">
                    {step.label}
                  </span>
                  <div className="flex-1 h-8 rounded-md bg-secondary overflow-hidden">
                    <div
                      className={`h-full ${step.color} rounded-md transition-all flex items-center px-3`}
                      style={{ width: `${Math.max(percentage, 2)}%` }}
                    >
                      {percentage > 10 && (
                        <span className="text-xs font-medium text-white">
                          {step.value.toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="w-20 text-right text-sm font-medium">
                    {step.value.toLocaleString()} ({Math.round(percentage)}%)
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Bottom row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <RecentCallsTable calls={(recentCalls as CallWithLead[]) ?? []} />
        <PendingActions followUps={(pendingFollowUps as (FollowUp & { leads: { company_name: string } | null })[]) ?? []} />
      </div>
    </div>
  );
}
