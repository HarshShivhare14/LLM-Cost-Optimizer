"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const NAV_LINKS = [
  { href: "/optimize", label: "Calculator" },
  { href: "/results", label: "Results" },
  { href: "/faq", label: "FAQ & Privacy" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const showBack = pathname !== "/";

  const handleBack = () => {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <nav
        aria-label="Primary Navigation"
        className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-6 py-3"
      >
        <div className="flex items-center gap-3">
          {showBack && (
            <button
              type="button"
              onClick={handleBack}
              aria-label="Go back"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:-translate-x-0.5 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 active:translate-x-0"
            >
              <span aria-hidden="true">←</span>
              <span>Back</span>
            </button>
          )}

          <Link
            href="/"
            className="group flex items-center gap-2.5 text-base font-extrabold tracking-tight focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <svg
              className="h-8 w-8 shrink-0 rounded-xl shadow-sm transition-all duration-200 group-hover:scale-105 group-hover:shadow-md group-hover:shadow-indigo-500/25"
              viewBox="0 0 36 36"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="nav-logo-grad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#4f46e5" />
                  <stop offset="55%" stopColor="#7c3aed" />
                  <stop offset="100%" stopColor="#0d9488" />
                </linearGradient>
              </defs>
              <rect width="36" height="36" rx="10" fill="url(#nav-logo-grad)" />
              <path
                d="M10 23.5L15.5 18L19.5 21.5L26 13.5"
                stroke="#ffffff"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M21.5 13.5H26V18"
                stroke="#ffffff"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="animate-gradient-text bg-gradient-to-r from-indigo-600 via-violet-600 to-teal-600 bg-clip-text text-transparent">
              LLM Cost Optimizer
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-1.5 text-sm sm:gap-4">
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
            className="hidden rounded-lg bg-gradient-to-r from-indigo-600 via-violet-600 to-teal-600 px-4 py-2 font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/25 active:translate-y-0 sm:inline-block"
          >
            Analyze Spend
          </Link>
        </div>
      </nav>
    </header>
  );
}
