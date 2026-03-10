import { createClient } from "@/lib/supabase/server";
import { LeadsClient } from "./leads-client";
import type { LeadWithEnrichment, LeadStatus } from "@/lib/types";

const LEADS_PER_PAGE = 50;

interface SearchParams {
  page?: string;
  status?: string;
  search?: string;
}

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page ?? "1", 10));
  const statusFilter = params.status ?? "all";
  const searchQuery = params.search ?? "";

  const supabase = await createClient();
  const from = (page - 1) * LEADS_PER_PAGE;
  const to = from + LEADS_PER_PAGE - 1;

  let query = supabase
    .from("leads")
    .select("*, enrichments(*)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (statusFilter && statusFilter !== "all") {
    query = query.eq("status", statusFilter);
  }

  if (searchQuery) {
    query = query.ilike("company_name", `%${searchQuery}%`);
  }

  const { data: leads, count } = await query;

  const totalPages = Math.ceil((count ?? 0) / LEADS_PER_PAGE);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Leads</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your freight forwarding leads
        </p>
      </div>

      <LeadsClient
        leads={(leads as LeadWithEnrichment[]) ?? []}
        totalCount={count ?? 0}
        currentPage={page}
        totalPages={totalPages}
        currentStatus={statusFilter as LeadStatus | "all"}
        currentSearch={searchQuery}
      />
    </div>
  );
}
