"use client";

import Image from "next/image";
import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function Home() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (session) {
      router.push("/generate");
    }
  }, [session, router]);

  const steps = [
    {
      number: "01",
      title: "Sign in",
      description: "Create a free account with Google. No credit card required.",
    },
    {
      number: "02",
      title: "Connect ChatGPT",
      description: "Follow our 30-second guide to grab your session token. We'll walk you through it.",
    },
    {
      number: "03",
      title: "Export your README",
      description: "We analyze your last 50 conversations and generate a personal AI context file.",
    },
  ];

  return (
    <main className="grid-bg min-h-screen">
      {/* Nav */}
      <nav className="flex items-center justify-between px-8 py-5 border-b border-black/5 bg-[#f8f8f8]/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <Image src="/T.png" alt="T.ai logo" width={32} height={32} className="rounded" />
          <span className="font-semibold text-[15px] tracking-tight">T.ai</span>
        </div>
        <button
          onClick={() => signIn("google", { callbackUrl: "/generate" })}
          disabled={status === "loading"}
          className="text-sm font-medium text-black/60 hover:text-black transition-colors"
        >
          Sign in
        </button>
      </nav>

      {/* Hero */}
      <section className="flex flex-col items-center justify-center text-center px-6 pt-24 pb-20">
        <div className="inline-flex items-center gap-2 bg-black text-white text-xs font-medium px-3 py-1.5 rounded-full mb-8">
          <span className="w-1.5 h-1.5 bg-green-400 rounded-full" />
          Free · No credit card
        </div>

        <h1 className="text-5xl sm:text-6xl font-bold tracking-tight leading-[1.08] max-w-2xl mb-6">
          Move your AI memory
          <br />
          <span className="text-black/40">to any AI.</span>
        </h1>

        <p className="text-lg text-black/50 max-w-md mb-10 leading-relaxed">
          Switch from ChatGPT to Claude, Gemini, or any AI — without starting over.
          We build a README your new AI can read to know everything about you.
        </p>

        <button
          onClick={() => signIn("google", { callbackUrl: "/generate" })}
          disabled={status === "loading"}
          className="bg-black text-white font-semibold px-8 py-3.5 rounded-xl hover:bg-black/85 transition-colors text-[15px] disabled:opacity-50"
        >
          {status === "loading" ? "Loading..." : "Get started free"}
        </button>

        <p className="text-xs text-black/30 mt-4">50 conversations · Always free</p>
      </section>

      {/* Steps */}
      <section className="max-w-3xl mx-auto px-6 pb-24">
        <div className="grid sm:grid-cols-3 gap-5">
          {steps.map((step) => (
            <div
              key={step.number}
              className="bg-white border border-black/8 rounded-2xl p-6"
            >
              <div className="text-xs font-mono text-black/30 mb-3">{step.number}</div>
              <h3 className="font-semibold text-[15px] mb-2">{step.title}</h3>
              <p className="text-sm text-black/50 leading-relaxed">{step.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="text-center pb-24 px-6">
        <p className="text-sm text-black/40 mb-6 max-w-sm mx-auto">
          Your conversations are never stored. We process them once, generate your README, and discard everything.
        </p>
        <button
          onClick={() => signIn("google", { callbackUrl: "/generate" })}
          className="border border-black/15 text-sm font-medium px-6 py-2.5 rounded-xl hover:bg-black hover:text-white transition-all"
        >
          Start now — it&apos;s free
        </button>
      </section>

      {/* Footer */}
      <footer className="border-t border-black/8 py-6 px-8 flex items-center justify-between text-xs text-black/30">
        <div className="flex items-center gap-2">
          <Image src="/T.png" alt="T.ai" width={18} height={18} className="rounded opacity-40" />
          <span>T.ai</span>
        </div>
        <span>Privacy-first AI migration tool</span>
      </footer>
    </main>
  );
}
