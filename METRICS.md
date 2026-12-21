# Product Metrics

## North Star metric

The North Star metric is **qualified workload reports completed per month**. A report counts as qualified when a target business user completes an analysis with enough workload information to produce a meaningful cost estimate and the report indicates a real LLM workload. Where the user chooses to share or save the report, that creates a stronger lead signal, but a report should not be counted as qualified merely because a visitor opens the landing page. This metric fits a tool that an engineering team may use a few times a year; daily active users would reward repeat visits that do not necessarily represent value.

## Three input metrics

1. **Workload-start-to-completion rate:** the share of visitors who add a workload and successfully reach a results page. A low rate indicates that the form is too demanding or the required input fields are unclear.
2. **Usable-workload rate:** the share of completed reports where request volume, input/output tokens, task type and quality requirement are known or reviewed rather than left as uncertain estimates. This is a proxy for report reliability, not a claim that the user's own production telemetry has been verified.
3. **Qualified report save/share rate:** the share of qualified reports that are saved by email, shared through a public URL, or produce a relevant Meterline follow-up action. Track the actions separately so a share is not treated as a sales lead.

## First instrumentation

Instrument `workload_started`, `workload_added`, `analysis_completed`, `analysis_failed`, `report_created`, `report_shared`, `lead_submitted`, and `meterline_cta_clicked`. Capture non-sensitive properties such as provider categories, task type, number of workload lines, whether AI intake or manual input was used, whether any fields were inferred, savings band, and failure code. Do not log raw prompts, emails, company names, or API credentials in analytics. Use server-side events for report and lead outcomes so blocked or refreshed browser events do not inflate counts.

## Direction-change threshold

After at least 100 workload starts, if fewer than 30% reach a completed report, I would simplify the intake and investigate which fields cause abandonment before spending effort on acquisition. After at least 50 qualified reports, if fewer than 2% produce a save, share, or relevant follow-up action, I would revisit whether the report gives users enough confidence and whether the target segment is too broad. These are proposed decision thresholds, not observed product performance.
