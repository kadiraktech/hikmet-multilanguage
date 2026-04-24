// Chat history types for managing multiple conversation sessions

export interface ChatSession {
  id: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  messageCount: number;
  firstMessage?: string; // Preview of first user message
}

export interface ChatHistoryState {
  sessions: ChatSession[];
  currentSessionId: string | null;
}
