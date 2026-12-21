import { z } from "zod";

export const LEAD_KINDS = ["save_report", "talk_to_meterline", "price_alerts"] as const;
export type LeadKind = (typeof LEAD_KINDS)[number];

/** Monthly LLM spend bands offered on the form. */
export const SPEND_BANDS = [
  { id: "under_1k", label: "Under $1,000" },
  { id: "1k_5k", label: "$1,000 to $5,000" },
  { id: "5k_25k", label: "$5,000 to $25,000" },
  { id: "25k_100k", label: "$25,000 to $100,000" },
  { id: "over_100k", label: "Over $100,000" },
  { id: "not_sure", label: "Not sure" },
] as const;
const BAND_IDS = SPEND_BANDS.map((b) => b.id) as [string, ...string[]];

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

/**
 * What a visitor may submit. `website` is a honeypot: real people never see it,
 * so anything in it marks the request as automated.
 */
export const leadInputSchema = z.object({
  kind: z.enum(LEAD_KINDS),
  reportId: z.string().regex(/^[A-Za-z0-9_-]{16}$/),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  company: optionalText(120),
  role: optionalText(120),
  spendBand: z.enum(BAND_IDS).optional(),
  website: z.string().max(200).optional(),
});
export type LeadInput = z.infer<typeof leadInputSchema>;

/** A lead as stored: the honeypot is never kept. */
export type NewLead = Omit<LeadInput, "website">;
