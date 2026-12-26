import { FAQ } from "@/lib/landing-copy";

/** Static, server-rendered FAQ below the form. No client JavaScript. */
export function LandingExtras() {
  return (
    <div className="mt-20">
      <section aria-labelledby="faq-title">
        <h2 id="faq-title" className="text-2xl font-bold tracking-tight">
          Questions
        </h2>
        <div className="mt-5 divide-y divide-line rounded-2xl border border-line bg-white">
          {FAQ.map((item) => (
            <details key={item.question} className="group p-5">
              <summary className="cursor-pointer text-[15px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand">
                {item.question}
              </summary>
              <p className="mt-3 text-[15px] leading-relaxed text-ink/85">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
