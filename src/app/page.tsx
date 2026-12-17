import { APP_NAME } from "@/lib/brand";
import { WorkloadForm } from "@/components/workload/workload-form";

export default function HomePage() {
  return (
    <>
      <a
        href="#workloads"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-ink"
      >
        Skip to workloads
      </a>
      <header className="mx-auto flex w-full max-w-3xl items-center px-5 pt-7 sm:px-6">
        <p className="text-xl font-semibold tracking-tight">{APP_NAME}</p>
      </header>

      <main className="mx-auto w-full max-w-3xl px-5 pb-24 sm:px-6">
        <section className="pb-10 pt-14 sm:pt-20">
          <h1 className="text-balance text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
            See what your LLM bill should cost.
          </h1>
          <p className="mt-5 max-w-xl text-pretty text-lg leading-relaxed text-muted">
            Describe your workloads, get a line-by-line breakdown of cheaper models, caching and batch savings. No
            signup until you see results.
          </p>
        </section>

        <section id="workloads" aria-label="Your workloads" className="scroll-mt-6">
          <WorkloadForm />
        </section>
      </main>
    </>
  );
}
