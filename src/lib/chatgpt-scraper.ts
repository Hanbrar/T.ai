import type {
  ChatGPTConversationsResponse,
  ChatGPTConversationDetail,
  ChatGPTMessage,
  ConversationSummary,
} from "@/types/chatgpt";

const CHATGPT_BASE = "https://chatgpt.com";

function buildHeaders(sessionToken: string): HeadersInit {
  return {
    Cookie: `__Secure-next-auth.session-token=${sessionToken}`,
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
    Referer: "https://chatgpt.com/",
    Accept: "application/json",
    "Accept-Language": "en-US,en;q=0.9",
  };
}

function extractMessagesFromMapping(
  detail: ChatGPTConversationDetail
): ChatGPTMessage[] {
  const messages: ChatGPTMessage[] = [];

  // Walk the mapping tree in order
  const nodes = Object.values(detail.mapping);
  const rootNode = nodes.find((n) => n.parent === null);
  if (!rootNode) return messages;

  const visited = new Set<string>();
  const queue: string[] = [rootNode.id];

  while (queue.length > 0) {
    const nodeId = queue.shift()!;
    if (visited.has(nodeId)) continue;
    visited.add(nodeId);

    const node = detail.mapping[nodeId];
    if (!node) continue;

    const msg = node.message;
    if (
      msg &&
      msg.content?.content_type === "text" &&
      msg.content.parts?.length > 0 &&
      (msg.author.role === "user" || msg.author.role === "assistant")
    ) {
      const text = msg.content.parts.join("").trim();
      if (text.length > 0) {
        messages.push({
          id: msg.id,
          role: msg.author.role as "user" | "assistant",
          content: text,
          created_at: msg.create_time || 0,
        });
      }
    }

    // Add children to queue (take last child = latest branch)
    if (node.children && node.children.length > 0) {
      queue.push(node.children[node.children.length - 1]);
    }
  }

  return messages;
}

async function fetchConversationList(
  sessionToken: string,
  limit: number
): Promise<ChatGPTConversationsResponse> {
  const url = `${CHATGPT_BASE}/backend-api/conversations?offset=0&limit=${limit}&order=updated`;
  const res = await fetch(url, { headers: buildHeaders(sessionToken) });

  if (res.status === 401 || res.status === 403) {
    throw new Error("INVALID_TOKEN");
  }
  if (!res.ok) {
    throw new Error(`ChatGPT API error: ${res.status}`);
  }

  return res.json();
}

async function fetchConversationDetail(
  sessionToken: string,
  conversationId: string
): Promise<ConversationSummary | null> {
  const url = `${CHATGPT_BASE}/backend-api/conversation/${conversationId}`;
  try {
    const res = await fetch(url, { headers: buildHeaders(sessionToken) });
    if (!res.ok) return null;

    const detail: ChatGPTConversationDetail = await res.json();
    const messages = extractMessagesFromMapping(detail);

    return {
      id: detail.id,
      title: detail.title || "Untitled",
      created_at: new Date(detail.create_time * 1000).toISOString(),
      updated_at: new Date(detail.update_time * 1000).toISOString(),
      messages,
    };
  } catch {
    return null;
  }
}

async function fetchInBatches<T, R>(
  items: T[],
  batchSize: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const batchResults = await Promise.allSettled(batch.map(fn));
    for (const result of batchResults) {
      if (result.status === "fulfilled") {
        results.push(result.value);
      }
    }
    // Small delay between batches to avoid rate limiting
    if (i + batchSize < items.length) {
      await new Promise((r) => setTimeout(r, 150));
    }
  }
  return results;
}

export async function scrapeConversations(
  sessionToken: string,
  limit = 50
): Promise<ConversationSummary[]> {
  // Step 1: Get conversation list (metadata only)
  const list = await fetchConversationList(sessionToken, limit);

  if (!list.items || list.items.length === 0) {
    return [];
  }

  const items = list.items.slice(0, limit);

  // Step 2: Fetch full details in parallel batches of 5
  const conversations = await fetchInBatches(items, 5, (item) =>
    fetchConversationDetail(sessionToken, item.id)
  );

  // Filter out nulls and empty conversations
  return conversations.filter(
    (c): c is ConversationSummary => c !== null && c.messages.length > 0
  );
}
