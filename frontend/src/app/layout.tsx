import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: "LLM Cost Optimizer — Deterministic AI FinOps & Model Routing",
  description:
    "Analyze your LLM workloads across 6 verified providers, prevent double-counting, and uncover real monthly savings.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/50 text-slate-900 antialiased selection:bg-indigo-500/20 selection:text-indigo-900">
        <Navbar />
        {children}
        <footer className="mt-16 border-t border-slate-200/80 bg-white/75 py-7 text-center text-xs text-slate-500">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-6 sm:flex-row">
            <span className="font-semibold text-slate-700">
              LLM Cost Optimizer — Deterministic FinOps Engine
            </span>
            <span>
              Verified pricing across OpenAI, Anthropic, Google, Mistral, DeepSeek &amp; Groq
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
