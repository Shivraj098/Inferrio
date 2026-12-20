import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ResultsView } from "@/components/results/results-view";
import { APP_NAME } from "@/lib/brand";
import { findModel } from "@/lib/catalog/models";
import { getBackend } from "@/lib/report/backend";
import { isValidReportId } from "@/lib/report/id";
import type { PublicReport } from "@/lib/report/public-report";
import { describeSavings, type LineMeta } from "@/lib/report/view-model";
import { siteUrl } from "@/lib/site";
import { TASK_LABELS } from "@/lib/workload/schema";

export const dynamic = "force-dynamic";

const load = cache(async (id: string): Promise<PublicReport | null> => {
  if (!isValidReportId(id)) return null;
  const { store } = getBackend();
  if (!store) return null;
  try {
    return await store.get(id);
  } catch {
    // A missing, unreadable or non-conforming record is treated as not found.
    return null;
  }
});

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const report = await load(id);
  if (!report) return { title: "Report not found", robots: { index: false, follow: false } };
  const { headline, detail } = describeSavings(report.analysis);
  const title = `${headline} on LLM costs | ${APP_NAME}`;
  const image = { url: `${siteUrl()}/r/${id}/og`, width: 1200, height: 630, alt: `${headline}. ${detail}.` };
  return {
    title,
    description: `${detail}. See which models, caching and batch options get there.`,
    robots: { index: false, follow: false },
    openGraph: { type: "website", title, description: detail, url: `${siteUrl()}/r/${id}`, siteName: APP_NAME, images: [image] },
    twitter: { card: "summary_large_image", title, description: detail, images: [image.url] },
  };
}

export default async function SharedReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const report = await load(id);
  if (!report) notFound();

  const metas: LineMeta[] = report.workloads.map((w, i) => ({
    title: `Workload ${i + 1}: ${TASK_LABELS[w.taskType]}`,
    taskLabel: TASK_LABELS[w.taskType],
    requestsPerMonth: w.requestsPerMonth,
    avgInputTokens: w.avgInputTokens,
    avgOutputTokens: w.avgOutputTokens,
  }));
  const models = [...new Set(report.workloads.map((w) => findModel(w.modelId)?.label ?? w.modelId))];
  const created = new Date(report.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <>
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-5 pt-7 sm:px-6">
        <Link href="/" className="text-xl font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
          {APP_NAME}
        </Link>
        <Link href="/" className="rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
          Check your own LLM bill
        </Link>
      </header>
      <main className="mx-auto w-full max-w-3xl px-5 pb-24 pt-8 sm:px-6">
        <ResultsView
          analysis={report.analysis}
          metas={metas}
          pricingChecked={report.pricingChecked}
          showVerdict={false}
          title="A shared LLM cost report"
          toolbar={
            <p className="text-[15px] text-muted">
              Created {created} for workloads on {models.join(", ")}. Names, emails and company details are never part of a shared report.
            </p>
          }
          footer={
            <section aria-labelledby="own-title" className="rounded-2xl border-2 border-brand bg-brand-wash p-6 sm:p-8">
              <h2 id="own-title" className="text-2xl font-bold tracking-tight">
                What should your LLM bill cost?
              </h2>
              <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-ink/85">
                Describe your own workloads and get a breakdown like this one in a couple of minutes. It&rsquo;s free and there&rsquo;s nothing to sign up for.
              </p>
              <Link href="/" className="mt-5 inline-flex h-11 items-center rounded-lg bg-brand px-5 text-[15px] font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                Check your own LLM bill
              </Link>
            </section>
          }
        />
      </main>
    </>
  );
}
