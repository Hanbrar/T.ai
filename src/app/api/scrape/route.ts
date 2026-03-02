import { NextRequest, NextResponse } from "next/server";
import { scrapeConversations } from "@/lib/chatgpt-scraper";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { sessionToken } = body;

    if (!sessionToken || typeof sessionToken !== "string") {
      return NextResponse.json(
        { error: "Session token is required" },
        { status: 400 }
      );
    }

    const token = sessionToken.trim();
    if (token.length < 20) {
      return NextResponse.json(
        { error: "Session token appears invalid" },
        { status: 400 }
      );
    }

    const conversations = await scrapeConversations(token, 50);

    if (conversations.length === 0) {
      return NextResponse.json(
        { error: "No conversations found. Make sure you are logged into ChatGPT and the token is valid." },
        { status: 404 }
      );
    }

    return NextResponse.json({ conversations, count: conversations.length });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";

    if (message === "INVALID_TOKEN") {
      return NextResponse.json(
        { error: "Invalid or expired token. Please get a fresh token from ChatGPT." },
        { status: 401 }
      );
    }

    console.error("[/api/scrape]", message);
    return NextResponse.json(
      { error: "Failed to fetch conversations. Please try again." },
      { status: 500 }
    );
  }
}
