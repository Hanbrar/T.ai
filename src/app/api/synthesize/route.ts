import { NextRequest, NextResponse } from "next/server";
import { parseConversations } from "@/lib/conversation-parser";
import { generateReadme } from "@/lib/readme-generator";
import type { ConversationSummary } from "@/types/chatgpt";

// Simple in-memory rate limiter (per IP, resets on server restart)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 5; // 5 requests per window
const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }

  if (entry.count >= RATE_LIMIT) {
    return false;
  }

  entry.count++;
  return true;
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a few minutes before trying again." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const { conversations } = body as { conversations: ConversationSummary[] };

    if (!Array.isArray(conversations) || conversations.length === 0) {
      return NextResponse.json(
        { error: "No conversations provided" },
        { status: 400 }
      );
    }

    const profile = parseConversations(conversations);
    const readme = await generateReadme(profile);

    return NextResponse.json({
      readme,
      conversationCount: profile.conversationCount,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[/api/synthesize]", message);
    return NextResponse.json(
      { error: "Failed to generate README. Please try again." },
      { status: 500 }
    );
  }
}

// Body size limit is handled via next.config.ts (serverActions.bodySizeLimit)
