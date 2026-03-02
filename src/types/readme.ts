export interface UserProfile {
  topics: string[];
  techStack: string[];
  activeProjects: Array<{ name: string; description: string }>;
  communicationStyle: string;
  preferences: string[];
  dateRange: { from: string; to: string };
  conversationCount: number;
  sampleExchanges: Array<{ userMessage: string; assistantMessage: string }>;
}

export interface GenerateResult {
  readme: string;
  conversationCount: number;
  generatedAt: string;
}
