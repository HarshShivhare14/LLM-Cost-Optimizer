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
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
      <nav
        aria-label="Primary Navigation"
        className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5"
      >
        <Link
          href="/"
          className="group flex items-center gap-2.5 text-base font-bold tracking-tight text-slate-900 transition-colors hover:text-indigo-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-teal-500 text-xs font-bold text-white shadow-sm transition-all duration-200 group-hover:scale-105 group-hover:shadow-md group-hover:shadow-indigo-500/25">
            $
          </span>
          <span>LLM Cost Optimizer</span>
        </Link>

        <div className="flex items-center gap-2 text-sm sm:gap-4">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-lg px-3 py-1.5 transition-all duration-200 ${
                  active
                    ? "bg-indigo-50 font-semibold text-indigo-700"
                    : "font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          <Link
            href="/optimize"
            className="hidden rounded-lg bg-gradient-to-r from-indigo-600 to-teal-600 px-4 py-2 font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/25 active:translate-y-0 sm:inline-block"
          >
            Analyze Spend
          </Link>
        </div>
      </nav>
    </header>
  );
}
