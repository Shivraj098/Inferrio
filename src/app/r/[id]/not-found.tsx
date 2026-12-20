import Link from "next/link";

export default function ReportNotFound() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center gap-4 px-6">
      <h1 className="text-3xl font-bold tracking-tight">We can&rsquo;t find that report</h1>
      <p className="text-lg text-muted">The link may be mistyped or the report may no longer exist. You can run a fresh one in a couple of minutes.</p>
      <p>
        <Link href="/" className="inline-flex h-11 items-center rounded-lg bg-brand px-5 text-[15px] font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
          Check your own LLM bill
        </Link>
      </p>
    </main>
  );
}
