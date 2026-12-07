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
  chatError: string | null;
  clearChatError: () => void;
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
  const hasUserSelectedCharRef = React.useRef(false);
  const [activeSubject, setActiveSubjectState] = useState<string>(initialSubject);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [prefillInput, setPrefillInput] = useState('');
  const clearChatError = useCallback(() => setChatError(null), []);

  // Hydrate persisted tutor persona preference on mount and sync across views
  useEffect(() => {
    let cancelled = false;
    fetch('/api/character')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const persisted = data?.preferences?.characterId;
        if (!cancelled && !hasUserSelectedCharRef.current && typeof persisted === 'string' && persisted) {
          setCharacterIdState(persisted);
        }
      })
      .catch((err) => console.error('Failed to load character preference:', err));

    const handleExternalChange = (ev: Event) => {
      const nextId = (ev as CustomEvent)?.detail?.characterId;
      if (typeof nextId === 'string' && nextId) {
        hasUserSelectedCharRef.current = true;
        setCharacterIdState(nextId);
      }
    };
    window.addEventListener('character-changed', handleExternalChange);
    return () => {
      cancelled = true;
      window.removeEventListener('character-changed', handleExternalChange);
    };
  }, []);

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
  }, [activeSubject, loadChat]);

  const setCharacterId = async (newId: string) => {
    hasUserSelectedCharRef.current = true;
    setCharacterIdState(newId);
    try {
      await fetch('/api/character', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ characterId: newId }),
      });
      window.dispatchEvent(new CustomEvent('character-changed', { detail: { characterId: newId } }));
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
    setChatError(null);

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

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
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
        setMessages((prev) => prev.filter((m) => m.id !== tempUserMsg.id));
        setChatError(data.detail || data.error || 'AI companion failed to respond. Please check your API key or try again.');
      }
    } catch (err: any) {
      setMessages((prev) => prev.filter((m) => m.id !== tempUserMsg.id));
      setChatError(err?.message || 'Could not reach the AI companion server.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <CompanionChatContext.Provider
      value={{
        messages,
        isLoading,
        chatError,
        clearChatError,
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
