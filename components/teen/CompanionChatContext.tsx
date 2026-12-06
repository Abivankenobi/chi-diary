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
  activeSubject: string;
  conversationId: string | null;
  prefillInput: string;
  setCharacterId: (id: string) => void;
  setActiveSubject: (subject: string) => void;
  setPrefillInput: (text: string) => void;
  loadChat: () => Promise<void>;
  sendMessage: (text?: string, extraMetadata?: any) => Promise<void>;
}

const CompanionChatContext = createContext<CompanionChatContextType | undefined>(undefined);

export function CompanionChatProvider({
  children,
  initialCharacterId = 'moss',
  initialSubject = 'Mathematics',
}: {
  children: ReactNode;
  initialCharacterId?: string;
  initialSubject?: string;
}) {
  const [characterId, setCharacterIdState] = useState<string>(initialCharacterId);
  const [activeSubject, setActiveSubjectState] = useState<string>(initialSubject);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [prefillInput, setPrefillInput] = useState('');

  const loadChat = useCallback(async () => {
    const subj = (activeSubject || 'Mathematics').trim();
    try {
      setMessages([]);
      setConversationId(null);
      const res = await fetch(`/api/chat?subject=${encodeURIComponent(subj)}`);
      const data = await res.json();
      if (data.conversationId) setConversationId(data.conversationId);
      if (Array.isArray(data.messages)) setMessages(data.messages);
    } catch (err) {
      console.error('Failed to load chat history:', err);
    }
  }, [activeSubject]);

  const setActiveSubject = useCallback((subject: string) => {
    const clean = (subject || '').trim() || 'Mathematics';
    setActiveSubjectState((prev) => (prev === clean ? prev : clean));
  }, []);

  useEffect(() => {
    loadChat();
  }, [characterId, activeSubject, loadChat]);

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
      const targetSubject = extraMetadata?.lessonContext?.subject || extraMetadata?.subject || activeSubject;
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          conversationId,
          characterId,
          subject: targetSubject,
          metadata: extraMetadata,
          lessonContext:
            extraMetadata?.lessonContext ||
            (extraMetadata?.chapterName
              ? { subject: targetSubject, chapterName: extraMetadata.chapterName }
              : { subject: targetSubject }),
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
        activeSubject,
        conversationId,
        prefillInput,
        setCharacterId,
        setActiveSubject,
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
