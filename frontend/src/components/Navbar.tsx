"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_LINKS = [
  { href: "/optimize", label: "Calculator" },
  { href: "/results", label: "Results" },
  { href: "/faq", label: "FAQ & Privacy" },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
      <nav
        aria-label="Primary Navigation"
        className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4"
      >
        <Link
          href="/"
          className="group flex items-center gap-2.5 text-base font-semibold tracking-tight text-white transition-colors hover:text-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-xs font-bold text-emerald-400 ring-1 ring-emerald-500/30 transition-all duration-200 group-hover:scale-105 group-hover:bg-emerald-500/25 group-hover:ring-emerald-400/60">
            $
          </span>
          <span>LLM Cost Optimizer</span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-5 text-sm">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-md px-2.5 py-1.5 transition-all duration-200 ${
                  active
                    ? "bg-slate-800/90 font-medium text-white"
                    : "text-slate-300 hover:bg-slate-900 hover:text-white"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          <Link
            href="/optimize"
            className="hidden rounded-lg bg-emerald-600 px-4 py-2 font-medium text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-500 hover:shadow-lg hover:shadow-emerald-500/25 active:translate-y-0 sm:inline-block"
          >
            Analyze Spend
          </Link>
        </div>
      </nav>
    </header>
  );
}
