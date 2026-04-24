import { useState, useCallback, useEffect } from 'react';
import type { ChatSession, ChatHistoryState } from '@/types/chat-history';
import type { Message } from './useChat';

const STORAGE_KEY = 'hikmet-chat-history';
const MESSAGES_KEY_PREFIX = 'hikmet-chat-messages-';

// Generate a unique session ID
const generateSessionId = () => {
  return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Generate a session title from the first message
const generateSessionTitle = (firstMessage: string): string => {
  const maxLength = 50;
  if (firstMessage.length <= maxLength) {
    return firstMessage;
  }
  return firstMessage.substring(0, maxLength) + '...';
};

export const useChatHistory = () => {
  const [historyState, setHistoryState] = useState<ChatHistoryState>(() => {
    try {
      const stored = sessionStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        // Convert date strings back to Date objects
        parsed.sessions = parsed.sessions.map((session: any) => ({
          ...session,
          createdAt: new Date(session.createdAt),
          updatedAt: new Date(session.updatedAt),
        }));
        return parsed;
      }
    } catch (error) {
      console.error('Failed to load chat history:', error);
    }
    return { sessions: [], currentSessionId: null };
  });

  // Save history to sessionStorage whenever it changes
  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(historyState));
    } catch (error) {
      console.error('Failed to save chat history:', error);
    }
  }, [historyState]);

  // Create a new chat session
  const createNewSession = useCallback((): string => {
    const newSessionId = generateSessionId();
    const newSession: ChatSession = {
      id: newSessionId,
      title: '', // Will be set from first message or default title
      createdAt: new Date(),
      updatedAt: new Date(),
      messageCount: 0,
    };

    setHistoryState(prev => ({
      sessions: [newSession, ...prev.sessions],
      currentSessionId: newSessionId,
    }));

    return newSessionId;
  }, []);

  // Update session with messages
  const updateSession = useCallback((sessionId: string, messages: Message[]) => {
    const userMessages = messages.filter(m => m.role === 'user');
    const firstUserMessage = userMessages[0]?.content;

    setHistoryState(prev => ({
      ...prev,
      sessions: prev.sessions.map(session =>
        session.id === sessionId
          ? {
              ...session,
              title: firstUserMessage ? generateSessionTitle(firstUserMessage) : session.title,
              updatedAt: new Date(),
              messageCount: messages.length,
              firstMessage: firstUserMessage,
            }
          : session
      ),
    }));

    // Save messages to sessionStorage
    try {
      sessionStorage.setItem(
        `${MESSAGES_KEY_PREFIX}${sessionId}`,
        JSON.stringify(messages)
      );
    } catch (error) {
      console.error('Failed to save messages:', error);
    }
  }, []);

  // Load messages for a session
  const loadSessionMessages = useCallback((sessionId: string): Message[] => {
    try {
      const stored = sessionStorage.getItem(`${MESSAGES_KEY_PREFIX}${sessionId}`);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (error) {
      console.error('Failed to load session messages:', error);
    }
    return [];
  }, []);

  // Switch to a different session
  const switchToSession = useCallback((sessionId: string) => {
    setHistoryState(prev => ({
      ...prev,
      currentSessionId: sessionId,
    }));
  }, []);

  // Delete a session
  const deleteSession = useCallback((sessionId: string) => {
    setHistoryState(prev => ({
      sessions: prev.sessions.filter(s => s.id !== sessionId),
      currentSessionId: prev.currentSessionId === sessionId ? null : prev.currentSessionId,
    }));

    // Remove messages from storage
    try {
      sessionStorage.removeItem(`${MESSAGES_KEY_PREFIX}${sessionId}`);
    } catch (error) {
      console.error('Failed to delete session messages:', error);
    }
  }, []);

  // Clear all history
  const clearAllHistory = useCallback(() => {
    // Remove all session messages
    historyState.sessions.forEach(session => {
      try {
        sessionStorage.removeItem(`${MESSAGES_KEY_PREFIX}${session.id}`);
      } catch (error) {
        console.error('Failed to delete session messages:', error);
      }
    });

    setHistoryState({ sessions: [], currentSessionId: null });
  }, [historyState.sessions]);

  return {
    sessions: historyState.sessions,
    currentSessionId: historyState.currentSessionId,
    createNewSession,
    updateSession,
    loadSessionMessages,
    switchToSession,
    deleteSession,
    clearAllHistory,
  };
};
