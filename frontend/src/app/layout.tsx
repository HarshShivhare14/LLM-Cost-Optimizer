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
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased selection:bg-emerald-500/30">
        <Navbar />
        {children}
        <footer className="mt-20 border-t border-slate-900 py-8 text-center text-xs text-slate-500">
          <div className="mx-auto max-w-6xl px-6 flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>LLM Cost Optimizer — Deterministic FinOps Engine</span>
            <span>Verified pricing across OpenAI, Anthropic, Google, Mistral, DeepSeek &amp; Groq</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
