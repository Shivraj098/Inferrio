import type { NewLead } from "./schema";

export interface LeadStore {
  create(lead: NewLead): Promise<void>;
}

type DbError = { message: string } | null;
export interface LeadClientLike {
  from(table: string): { insert(row: Record<string, unknown>): PromiseLike<{ error: DbError }> };
}

/** Contact details live in their own table, apart from the public report data. */
export function createSupabaseLeadStore(client: LeadClientLike): LeadStore {
  return {
    async create(lead) {
      const { error } = await client.from("leads").insert({
        report_id: lead.reportId,
        kind: lead.kind,
        email: lead.email,
        company: lead.company ?? null,
        role: lead.role ?? null,
        spend_band: lead.spendBand ?? null,
      });
      if (error) throw new Error("lead insert failed");
    },
  };
}

/** Development only: leads are kept in memory and lost on restart. */
export function createMemoryLeadStore(sink: NewLead[] = []): LeadStore & { all: () => NewLead[] } {
  return {
    async create(lead) {
      sink.push(lead);
    },
    all: () => sink,
  };
}
