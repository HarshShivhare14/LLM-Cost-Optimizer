import Link from "next/link";

export function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
      <nav
        aria-label="Primary Navigation"
        className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4"
      >
        <Link
          href="/"
          className="flex items-center gap-2.5 text-base font-semibold tracking-tight text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-xs font-bold text-emerald-400 ring-1 ring-emerald-500/30">
            $
          </span>
          <span>LLM Cost Optimizer</span>
        </Link>

        <div className="flex items-center gap-6 text-sm text-slate-300">
          <Link href="/optimize" className="hover:text-white transition-colors">
            Calculator
          </Link>
          <Link href="/results" className="hover:text-white transition-colors">
            Results
          </Link>
          <Link href="/faq" className="hover:text-white transition-colors">
            FAQ &amp; Privacy
          </Link>
          <Link
            href="/optimize"
            className="hidden rounded-lg bg-emerald-600 px-3.5 py-1.5 font-medium text-white hover:bg-emerald-500 transition-colors sm:inline-block"
          >
            Analyze Spend
          </Link>
        </div>
      </nav>
    </header>
  );
}
