import { FAQ, SOCIAL_PROOF } from "@/lib/landing-copy";

/** Static, server-rendered sections below the form: mocked social proof and the FAQ. No client JavaScript. */
export function LandingExtras() {
  return (
    <div className="mt-20 flex flex-col gap-14">
      <section aria-labelledby="proof-title">
        <h2 id="proof-title" className="text-2xl font-bold tracking-tight">
          What people say
        </h2>
        <p className="mt-2 inline-block rounded-md bg-amber-100 px-2.5 py-1 text-sm font-semibold text-amber-950">
          Mocked: illustrative examples, not real users or real results
        </p>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2">
          {SOCIAL_PROOF.map((item) => (
            <li key={item.quote} className="rounded-2xl border border-line bg-white p-5">
              <p className="text-[15px] leading-relaxed">&ldquo;{item.quote}&rdquo;</p>
              <p className="mt-3 text-sm text-muted">{item.who}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="faq-title">
        <h2 id="faq-title" className="text-2xl font-bold tracking-tight">
          Questions
        </h2>
        <div className="mt-5 divide-y divide-line rounded-2xl border border-line bg-white">
          {FAQ.map((item) => (
            <details key={item.question} className="group p-5">
              <summary className="cursor-pointer text-[15px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand">{item.question}</summary>
              <p className="mt-3 text-[15px] leading-relaxed text-ink/85">{item.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
