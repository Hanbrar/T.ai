import type { ConversationSummary } from "@/types/chatgpt";
import type { UserProfile } from "@/types/readme";

const TECH_KEYWORDS = [
  "javascript", "typescript", "python", "rust", "go", "java", "c++", "c#",
  "react", "next.js", "nextjs", "vue", "angular", "svelte", "node.js", "nodejs",
  "express", "fastapi", "django", "flask", "rails", "laravel", "spring",
  "tailwind", "css", "html", "sql", "postgresql", "mysql", "mongodb", "redis",
  "docker", "kubernetes", "aws", "gcp", "azure", "vercel", "netlify",
  "git", "github", "graphql", "rest", "api", "prisma", "drizzle", "supabase",
  "stripe", "firebase", "openai", "anthropic", "langchain", "tensorflow", "pytorch",
];

function detectTechStack(conversations: ConversationSummary[]): string[] {
  const found = new Set<string>();
  const allText = conversations
    .flatMap((c) => c.messages.map((m) => m.content.toLowerCase()))
    .join(" ");

  for (const tech of TECH_KEYWORDS) {
    if (allText.includes(tech)) {
      found.add(tech);
    }
  }

  return Array.from(found).slice(0, 20);
}

function detectTopics(conversations: ConversationSummary[]): string[] {
  const titles = conversations.map((c) => c.title).filter(Boolean);
  // Return unique-ish titles as topic signals (first 15)
  const seen = new Set<string>();
  const topics: string[] = [];
  for (const title of titles) {
    const key = title.toLowerCase().split(" ").slice(0, 3).join(" ");
    if (!seen.has(key)) {
      seen.add(key);
      topics.push(title);
    }
    if (topics.length >= 15) break;
  }
  return topics;
}

function detectProjects(conversations: ConversationSummary[]): Array<{ name: string; description: string }> {
  const projects: Array<{ name: string; description: string }> = [];
  const projectKeywords = ["project", "building", "working on", "app", "website", "tool", "platform"];

  for (const conv of conversations) {
    const userMessages = conv.messages.filter((m) => m.role === "user");
    for (const msg of userMessages) {
      const lower = msg.content.toLowerCase();
      if (projectKeywords.some((k) => lower.includes(k)) && msg.content.length > 40) {
        // Extract a snippet as project signal
        const snippet = msg.content.slice(0, 120).replace(/\n/g, " ").trim();
        if (!projects.find((p) => p.description.includes(snippet.slice(0, 30)))) {
          projects.push({
            name: conv.title || "Unnamed project",
            description: snippet,
          });
        }
        if (projects.length >= 5) break;
      }
    }
    if (projects.length >= 5) break;
  }

  return projects;
}

function inferCommunicationStyle(conversations: ConversationSummary[]): string {
  const userMessages = conversations
    .flatMap((c) => c.messages.filter((m) => m.role === "user"))
    .slice(0, 30);

  if (userMessages.length === 0) return "Direct and technical";

  const avgLength =
    userMessages.reduce((sum, m) => sum + m.content.length, 0) /
    userMessages.length;

  const hasCodeRequests = userMessages.some(
    (m) => m.content.toLowerCase().includes("code") || m.content.includes("```")
  );

  const isVerbose = avgLength > 300;
  const isTerse = avgLength < 80;

  const parts: string[] = [];
  if (isTerse) parts.push("Concise and direct");
  else if (isVerbose) parts.push("Detailed and thorough in explanations");
  else parts.push("Balanced — clear but not overly verbose");

  if (hasCodeRequests) parts.push("technically oriented with frequent code requests");

  return parts.join(", ");
}

function extractPreferences(conversations: ConversationSummary[]): string[] {
  const prefs: string[] = [];
  const prefPatterns = [
    /always use (\w[\w\s.]+)/gi,
    /prefer (\w[\w\s.]+) over/gi,
    /don[''`]t use (\w[\w\s.]+)/gi,
    /use (\w[\w\s.]+) instead/gi,
    /i want (\w[\w\s.]+)/gi,
  ];

  const userMessages = conversations
    .flatMap((c) => c.messages.filter((m) => m.role === "user"))
    .map((m) => m.content);

  const seen = new Set<string>();
  for (const text of userMessages) {
    for (const pattern of prefPatterns) {
      pattern.lastIndex = 0;
      let match;
      while ((match = pattern.exec(text)) !== null) {
        const pref = match[0].trim().slice(0, 80);
        if (!seen.has(pref) && pref.length > 5) {
          seen.add(pref);
          prefs.push(pref);
        }
        if (prefs.length >= 10) break;
      }
      if (prefs.length >= 10) break;
    }
    if (prefs.length >= 10) break;
  }

  return prefs;
}

function selectHighSignalExchanges(
  conversations: ConversationSummary[],
  count = 10
): Array<{ userMessage: string; assistantMessage: string }> {
  const exchanges: Array<{ userMessage: string; assistantMessage: string }> = [];

  // Sort by message length (more content = more signal)
  const sorted = [...conversations].sort(
    (a, b) => b.messages.length - a.messages.length
  );

  for (const conv of sorted) {
    const msgs = conv.messages;
    // Take first exchange and last exchange from each conversation
    for (let i = 0; i < msgs.length - 1; i++) {
      if (msgs[i].role === "user" && msgs[i + 1].role === "assistant") {
        const userMsg = msgs[i].content.slice(0, 200).replace(/\n/g, " ");
        const asstMsg = msgs[i + 1].content.slice(0, 200).replace(/\n/g, " ");
        if (userMsg.length > 20) {
          exchanges.push({ userMessage: userMsg, assistantMessage: asstMsg });
        }
        // Only take 1-2 exchanges per conversation
        break;
      }
    }
    if (exchanges.length >= count) break;
  }

  return exchanges.slice(0, count);
}

export function parseConversations(conversations: ConversationSummary[]): UserProfile {
  if (conversations.length === 0) {
    throw new Error("No conversations to parse");
  }

  const sorted = [...conversations].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  return {
    topics: detectTopics(conversations),
    techStack: detectTechStack(conversations),
    activeProjects: detectProjects(conversations),
    communicationStyle: inferCommunicationStyle(conversations),
    preferences: extractPreferences(conversations),
    dateRange: {
      from: sorted[0].created_at.split("T")[0],
      to: sorted[sorted.length - 1].created_at.split("T")[0],
    },
    conversationCount: conversations.length,
    sampleExchanges: selectHighSignalExchanges(conversations),
  };
}
