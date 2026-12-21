import type { LeadKind } from "@/lib/leads/schema";
import type { EmailMessage } from "./mailer";

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

interface TemplateInput {
  kind: LeadKind;
  reportUrl: string;
  /** e.g. "Could save $32,586 a year" */
  headline: string;
  pricingChecked: string;
  appName: string;
}

/** Plain, short, and honest about what the email is and why it was sent. */
export function buildLeadEmail(input: TemplateInput): Omit<EmailMessage, "to"> {
  const { kind, reportUrl, headline, pricingChecked, appName } = input;
  const intro: Record<LeadKind, { subject: string; lead: string }> = {
    save_report: { subject: `Your ${appName} report: ${headline}`, lead: "Here is the link to the report you asked us to save." },
    talk_to_meterline: {
      subject: `Your request to talk to Meterline`,
      lead: "We have recorded your request to talk to Meterline about the savings in your report, and passed this address on so someone can follow up.",
    },
    price_alerts: {
      subject: `You're on the list for price drops`,
      lead: "You asked to hear when prices drop for the models in your report. We have saved this address for that, and your report is below.",
    },
  };
  const { subject, lead } = intro[kind];
  const note = `This report uses the pricing catalogue last reviewed on ${pricingChecked}. Individual provider check dates are documented in the pricing sources. Savings are estimates, not quotes.`;
  const why = `You are getting this because you asked for it on ${appName}. We will not add you to a mailing list.`;

  const text = [lead, "", `${headline}`, reportUrl, "", note, "", why].join("\n");
  const html = `<div style="font-family:system-ui,sans-serif;max-width:560px;line-height:1.5;color:#0f1b2d">
<p>${escapeHtml(lead)}</p>
<p style="font-size:18px;font-weight:700">${escapeHtml(headline)}</p>
<p><a href="${escapeHtml(reportUrl)}" style="color:#2338d8">${escapeHtml(reportUrl)}</a></p>
<p style="color:#566377;font-size:14px">${escapeHtml(note)}</p>
<p style="color:#566377;font-size:14px">${escapeHtml(why)}</p>
</div>`;
  return { subject, text, html };
}
