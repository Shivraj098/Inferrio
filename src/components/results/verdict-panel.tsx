import type { ReactNode } from "react";
import type { Verdict } from "@/lib/engine/analyze";
import { formatUsd } from "@/lib/format";

interface Props {
  verdict: Verdict;
  alreadyEfficient: boolean;
  savingsMonthly: number;
  /** The next step for this verdict, e.g. a form that opens on request. */
  action?: ReactNode;
}

/**
 * The next-step message depends on how much there is to save, and never claims
 * more than the numbers show. Between $50 and $1,000 a month there is no
 * special message.
 */
export function VerdictPanel({ verdict, alreadyEfficient, savingsMonthly, action }: Props) {
  if (verdict === "high") {
    return (
      <section aria-labelledby="verdict-title" className="rounded-2xl border-2 border-brand bg-brand-wash p-6 sm:p-8">
        <h2 id="verdict-title" className="text-2xl font-bold tracking-tight">
          There&rsquo;s more than {formatUsd(1000)} a month to capture here
        </h2>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink/85">
          Meterline sells committed-use LLM capacity at a discount and runs a gateway that sends each request to the cheapest model that can handle it. The
          report above already includes an assumed 20% committed discount; Meterline can help you capture the model, routing and caching savings as well.
        </p>
        <div className="mt-5">{action}</div>
      </section>
    );
  }
  if (verdict === "low") {
    return (
      <section aria-labelledby="verdict-title" className="rounded-2xl border border-line bg-white p-6 sm:p-8">
        <h2 id="verdict-title" className="text-2xl font-bold tracking-tight">
          {alreadyEfficient ? "Your setup is already efficient" : "There isn\u2019t much to save here"}
        </h2>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink/85">
          {alreadyEfficient
            ? "We couldn\u2019t find a cheaper suitable model, a caching option or a batch option that lowers this bill. The only saving left is the assumed committed discount, and we haven\u2019t invented any more."
            : `The savings we found come to ${formatUsd(savingsMonthly)} a month, which is below the point where changing models is usually worth the testing effort.`}
        </p>
        <p className="mt-3 max-w-2xl text-[15px] text-ink/85">Prices change often. We can tell you when they drop for the models you use.</p>
        <div className="mt-5">{action}</div>
      </section>
    );
  }
  return null;
}
