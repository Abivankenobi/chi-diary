'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { CHARACTERS } from '@/lib/characters';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'mentor' | 'system';
  content: string;
  metadata?: any;
  createdAt: string;
}

interface CompanionChatContextType {
  messages: ChatMessage[];
  isLoading: boolean;
  characterId: string;
  conversationId: string | null;
  prefillInput: string;
  setCharacterId: (id: string) => void;
  setPrefillInput: (text: string) => void;
  loadChat: () => Promise<void>;
  sendMessage: (text?: string, extraMetadata?: any) => Promise<void>;
}

const CompanionChatContext = createContext<CompanionChatContextType | undefined>(undefined);

export function CompanionChatProvider({
  children,
  initialCharacterId = 'moss',
}: {
  children: ReactNode;
  initialCharacterId?: string;
}) {
  const [characterId, setCharacterIdState] = useState<string>(initialCharacterId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [prefillInput, setPrefillInput] = useState('');

  const loadChat = useCallback(async () => {
    try {
      const res = await fetch('/api/chat');
      const data = await res.json();
      if (data.conversationId) setConversationId(data.conversationId);
      if (data.messages) setMessages(data.messages);
    } catch (err) {
      console.error('Failed to load chat history:', err);
    }
  }, []);

  useEffect(() => {
    loadChat();
  }, [characterId, loadChat]);

  const setCharacterId = async (newId: string) => {
    setCharacterIdState(newId);
    try {
      await fetch('/api/character', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ characterId: newId }),
      });
    } catch (err) {
      console.error('Failed to save character preference:', err);
    }
  };

  const sendMessage = async (textToSend?: string, extraMetadata?: any) => {
    const text = (textToSend || prefillInput).trim();
    if (!text || isLoading) return;

    if (!textToSend) setPrefillInput('');

    const tempUserMsg: ChatMessage = {
      id: 'temp-' + Date.now(),
      role: 'user',
      content: text,
      metadata: extraMetadata,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, tempUserMsg]);
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          conversationId,
          characterId,
          metadata: extraMetadata,
          lessonContext: extraMetadata?.lessonContext || (extraMetadata?.chapterName ? { subject: extraMetadata.subject, chapterName: extraMetadata.chapterName } : undefined),
        }),
      });

      const data = await res.json();
      if (data.success) {
        if (data.conversationId) setConversationId(data.conversationId);
        const role = data.enforcement?.isIntervention ? 'mentor' : 'assistant';
        const botMsg: ChatMessage = {
          id: data.botMessageId || 'bot-' + Date.now(),
          role,
          content: data.enforcement?.responseContent || data.reply || '',
          metadata: data.enforcement?.isIntervention
            ? {
                mentorIntervention: data.enforcement.mentorIntervention,
                reasonCode: data.enforcement.reasonCode,
              }
            : null,
          createdAt: new Date().toISOString(),
        };

        if (data.reward) {
          window.dispatchEvent(new CustomEvent('study-reward-earned', { detail: data.reward }));
        }

        setMessages((prev) => [...prev, botMsg]);
      } else {
        console.error('Chat error:', data.error);
      }
    } catch (err) {
      console.error('Failed to send chat message:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <CompanionChatContext.Provider
      value={{
        messages,
        isLoading,
        characterId,
        conversationId,
        prefillInput,
        setCharacterId,
        setPrefillInput,
        loadChat,
        sendMessage,
      }}
    >
      {children}
    </CompanionChatContext.Provider>
  );
}

export function useCompanionChat() {
  const ctx = useContext(CompanionChatContext);
  if (!ctx) {
    throw new Error('useCompanionChat must be used within a CompanionChatProvider');
  }
  return ctx;
}
