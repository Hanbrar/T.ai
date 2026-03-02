"use client";

import { useState } from "react";
import { useSession, signIn } from "next-auth/react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { ConversationSummary } from "@/types/chatgpt";

type Step = "idle" | "scraping" | "synthesizing" | "done" | "error";

export default function GeneratePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [token, setToken] = useState("");
  const [step, setStep] = useState<Step>("idle");
  const [readme, setReadme] = useState("");
  const [convCount, setConvCount] = useState(0);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  if (status === "loading") {
    return (
      <div className="grid-bg min-h-screen flex items-center justify-center">
        <div className="w-5 h-5 border-2 border-black/20 border-t-black rounded-full animate-spin" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="grid-bg min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-black/50 text-sm">Sign in to continue</p>
        <button
          onClick={() => signIn("google", { callbackUrl: "/generate" })}
          className="bg-black text-white font-semibold px-6 py-3 rounded-xl text-sm"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  async function handleGenerate() {
    if (!token.trim()) return;
    setError("");
    setStep("scraping");

    try {
      // Step 1: Scrape
      const scrapeRes = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionToken: token.trim() }),
      });

      const scrapeData = await scrapeRes.json();
      if (!scrapeRes.ok) {
        throw new Error(scrapeData.error || "Failed to fetch conversations");
      }

      const conversations: ConversationSummary[] = scrapeData.conversations;
      setConvCount(conversations.length);
      setStep("synthesizing");

      // Step 2: Synthesize
      const synthRes = await fetch("/api/synthesize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversations }),
      });

      const synthData = await synthRes.json();
      if (!synthRes.ok) {
        throw new Error(synthData.error || "Failed to generate README");
      }

      setReadme(synthData.readme);
      setStep("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setStep("error");
    }
  }

  function handleCopy() {
    navigator.clipboard.writeText(readme);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleDownload() {
    const blob = new Blob([readme], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ai-context-profile.md";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid-bg min-h-screen">
      {/* Nav */}
      <nav className="flex items-center justify-between px-8 py-5 border-b border-black/5 bg-[#f8f8f8]/80 backdrop-blur-sm sticky top-0 z-10">
        <button onClick={() => router.push("/")} className="flex items-center gap-3">
          <Image src="/T.png" alt="T.ai" width={28} height={28} className="rounded" />
          <span className="font-semibold text-[15px] tracking-tight">T.ai</span>
        </button>
        <div className="flex items-center gap-3">
          {session.user?.image && (
            <Image
              src={session.user.image}
              alt="Avatar"
              width={28}
              height={28}
              className="rounded-full"
            />
          )}
          <span className="text-sm text-black/50">{session.user?.name}</span>
        </div>
      </nav>

      <main className="max-w-2xl mx-auto px-6 py-12">
        {step === "idle" || step === "error" ? (
          <>
            <h1 className="text-2xl font-bold tracking-tight mb-1">Export your ChatGPT memory</h1>
            <p className="text-black/50 text-sm mb-10">
              Follow the steps below to get your session token, then paste it in.
            </p>

            {/* Guide */}
            <div className="bg-white border border-black/8 rounded-2xl p-6 mb-6">
              <h2 className="font-semibold text-sm mb-4">How to get your session token</h2>
              <ol className="space-y-4">
                {[
                  <>Open <a href="https://chatgpt.com" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">chatgpt.com</a> and make sure you&apos;re logged in.</>,
                  <>Press <kbd className="bg-black/5 border border-black/10 rounded px-1.5 py-0.5 text-xs font-mono">F12</kbd> to open DevTools (or right-click → Inspect).</>,
                  <>Go to the <span className="font-medium">Application</span> tab → <span className="font-medium">Cookies</span> → <code className="bg-black/5 px-1 rounded text-xs">https://chatgpt.com</code></>,
                  <>Find the cookie named <code className="bg-black/5 px-1.5 py-0.5 rounded text-xs font-mono">__Secure-next-auth.session-token</code></>,
                  <>Click it, select the entire value in the bottom panel, and copy it.</>,
                ].map((text, i) => (
                  <li key={i} className="flex gap-3 text-sm text-black/70">
                    <span className="shrink-0 w-5 h-5 bg-black text-white rounded-full text-xs flex items-center justify-center font-mono">
                      {i + 1}
                    </span>
                    <span className="leading-relaxed">{text}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Token input */}
            <div className="bg-white border border-black/8 rounded-2xl p-6">
              <label className="block text-sm font-semibold mb-3">
                Paste your session token
              </label>
              <input
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste token here..."
                className="w-full bg-black/3 border border-black/10 rounded-xl px-4 py-3 text-sm font-mono placeholder:text-black/25 outline-none focus:border-black/25 transition-colors"
              />
              {token && (
                <p className="text-xs text-black/30 mt-2">
                  Token received — used once, never stored.
                </p>
              )}

              {error && (
                <div className="mt-4 bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              <button
                onClick={handleGenerate}
                disabled={!token.trim()}
                className="mt-4 w-full bg-black text-white font-semibold py-3 rounded-xl text-sm hover:bg-black/85 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Generate my README
              </button>
            </div>
          </>
        ) : step === "scraping" || step === "synthesizing" ? (
          <div className="flex flex-col items-center justify-center py-24 gap-6">
            <div className="w-8 h-8 border-2 border-black/15 border-t-black rounded-full animate-spin" />
            <div className="text-center">
              <p className="font-semibold text-[15px] mb-1">
                {step === "scraping" ? "Fetching your conversations..." : "Building your README..."}
              </p>
              <p className="text-sm text-black/40">
                {step === "scraping"
                  ? "Pulling the last 50 conversations from ChatGPT"
                  : `Analyzing ${convCount} conversations with AI`}
              </p>
            </div>
            <div className="flex gap-2 mt-2">
              {["Fetching", "Analyzing", "Writing"].map((label, i) => (
                <div key={label} className="flex items-center gap-2">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      (step === "scraping" && i === 0) ||
                      (step === "synthesizing" && i <= 1)
                        ? "bg-black"
                        : "bg-black/15"
                    }`}
                  />
                  <span className="text-xs text-black/40">{label}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Done */
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-2xl font-bold tracking-tight mb-0.5">Your README is ready</h1>
                <p className="text-sm text-black/40">
                  Generated from {convCount} conversations
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleCopy}
                  className="bg-black text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-black/85 transition-colors"
                >
                  {copied ? "Copied!" : "Copy"}
                </button>
                <button
                  onClick={handleDownload}
                  className="border border-black/15 text-sm font-medium px-4 py-2 rounded-lg hover:bg-black/4 transition-colors"
                >
                  Download .md
                </button>
              </div>
            </div>

            <div className="bg-white border border-black/8 rounded-2xl p-6 mb-6">
              <pre className="text-sm text-black/80 whitespace-pre-wrap font-mono leading-relaxed overflow-auto max-h-[60vh]">
                {readme}
              </pre>
            </div>

            <div className="bg-black/3 border border-black/6 rounded-xl px-5 py-4 text-sm text-black/50">
              <span className="font-medium text-black/70">Next:</span> Paste this README into Claude, Gemini, or any AI at the start of your conversation. Tell it: &quot;Read this and commit it to memory.&quot;
            </div>

            <button
              onClick={() => { setStep("idle"); setToken(""); setReadme(""); }}
              className="mt-6 text-sm text-black/40 hover:text-black transition-colors"
            >
              Start over
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
