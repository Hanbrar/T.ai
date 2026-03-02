export interface ChatGPTMessage {
  id: string;
  role: "user" | "assistant" | "system" | "tool";
  content: string;
  created_at: number;
}

export interface ConversationSummary {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  messages: ChatGPTMessage[];
}

export interface ChatGPTConversationsResponse {
  items: Array<{
    id: string;
    title: string;
    create_time: number;
    update_time: number;
  }>;
  total: number;
  limit: number;
  offset: number;
}

export interface ChatGPTConversationDetail {
  id: string;
  title: string;
  create_time: number;
  update_time: number;
  mapping: Record<string, {
    id: string;
    parent: string | null;
    children: string[];
    message: {
      id: string;
      author: { role: string };
      content: {
        content_type: string;
        parts: string[];
      };
      create_time: number;
      status: string;
    } | null;
  }>;
}
