'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Send, RefreshCw } from 'lucide-react';
import MentorDialog from './MentorDialog';
import { CHARACTERS } from '@/lib/characters';

interface Props {
  characterId: string;
  diaryContext?: string;
  onClearDiaryContext?: () => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'mentor' | 'system';
  content: string;
  metadata?: any;
  createdAt: string;
}

const AVATAR_RINGS: Record<string, string> = {
  moss: 'ring-4 ring-[#22C55E]/40 border-[#15803D]',
  nova: 'ring-4 ring-[#8B5CF6]/40 border-[#7C3AED]',
  pip: 'ring-4 ring-[#0EA5E9]/40 border-[#0284C7]',
};

export default function ChatPanel({ characterId, diaryContext, onClearDiaryContext }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const character = CHARACTERS[characterId] || CHARACTERS.moss;
  const avatarRing = AVATAR_RINGS[characterId] || 'border-stone-300';

  useEffect(() => {
    loadChat();
  }, [characterId]);

  useEffect(() => {
    if (diaryContext) {
      setInputText(diaryContext);
    }
  }, [diaryContext]);

  const loadChat = async () => {
    try {
      const res = await fetch('/api/chat');
      const data = await res.json();
      if (data.conversationId) setConversationId(data.conversationId);
      if (data.messages) setMessages(data.messages);
    } catch (err) {
      console.error('Failed to load chat history:', err);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isLoading) return;

    if (!textToSend) setInputText('');
    if (diaryContext && onClearDiaryContext) onClearDiaryContext();

    const tempUserMsg: ChatMessage = {
      id: 'temp-' + Date.now(),
      role: 'user',
      content: text,
      createdAt: new Date().toISOString(),
    };

    setMessages(prev => [...prev, tempUserMsg]);
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          conversationId,
          characterId,
        }),
      });

      const data = await res.json();
      if (data.success) {
        if (data.conversationId) setConversationId(data.conversationId);
        const role = data.enforcement.isIntervention ? 'mentor' : 'assistant';
        const botMsg: ChatMessage = {
          id: data.botMessageId,
          role,
          content: data.enforcement.responseContent,
          metadata: data.enforcement.isIntervention ? {
            mentorIntervention: data.enforcement.mentorIntervention,
            reasonCode: data.enforcement.reasonCode,
          } : null,
          createdAt: new Date().toISOString(),
        };

        if (data.reward) {
          window.dispatchEvent(new CustomEvent('study-reward-earned', { detail: data.reward }));
        }
        setMessages(prev => [...prev, botMsg]);
      } else {
        alert(data.error || 'Failed to send message');
      }
    } catch (err) {
      console.error('Failed to send chat message:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[650px] bg-white rounded-2xl border-2 border-stone-200 shadow-xs overflow-hidden">
      {/* Header */}
      <div className="px-5 py-3.5 border-b-2 border-stone-100 bg-stone-50/70 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl bg-white border-2 ${avatarRing} flex items-center justify-center text-xl shadow-xs shrink-0`}>
            {character.avatar}
          </div>
          <div>
            <h3 className="font-heading font-black text-[#1F2937] text-sm flex items-center gap-1.5">
              Chatting with {character.name}
            </h3>
            <p className="text-xs text-[#4B5563] font-medium">
              {character.style}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadChat}
          title="Refresh chat"
          aria-label="Refresh chat history"
          className="w-10 h-10 inline-flex items-center justify-center text-stone-400 hover:text-[#1F2937] hover:bg-stone-200/60 rounded-xl transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-[#F8FAFC]">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-[#4B5563]">
            <span className="text-4xl mb-3">{character.avatar}</span>
            <p className="text-base font-heading font-black text-[#1F2937]">
              Say hello to {character.name}!
            </p>
            <p className="text-xs text-[#4B5563] max-w-sm mt-1.5 leading-relaxed">
              Ask for hints on a tricky concept, review your study notebook pointers, or explore practice problems together.
            </p>
            {/* Prompt Chips Above Composer */}
            <div className="flex flex-wrap gap-2 justify-center mt-5">
              <button
                type="button"
                onClick={() => handleSendMessage("Can you explain how momentum works in physics?")}
                className="text-xs font-heading font-bold bg-white border-2 border-stone-200 hover:border-[#15803D] hover:bg-[#DCFCE7] text-[#1F2937] px-3.5 py-2 rounded-full shadow-2xs transition-all active:scale-95"
              >
                Explain a physics concept
              </button>
              <button
                type="button"
                onClick={() => handleSendMessage("I feel overwhelmed with school this week.")}
                className="text-xs font-heading font-bold bg-white border-2 border-stone-200 hover:border-[#15803D] hover:bg-[#DCFCE7] text-[#1F2937] px-3.5 py-2 rounded-full shadow-2xs transition-all active:scale-95"
              >
                Reflect on school stress
              </button>
            </div>
          </div>
        ) : (
          messages.map((m) => {
            const isUser = m.role === 'user';
            const isMentor = m.role === 'mentor';

            if (isMentor && m.metadata?.mentorIntervention) {
              return (
                <MentorDialog
                  key={m.id}
                  intervention={m.metadata.mentorIntervention}
                  onSelectAlternative={(alt) => handleSendMessage(`I would like to: ${alt}`)}
                />
              );
            }

            return (
              <div
                key={m.id}
                className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className={`w-8 h-8 rounded-xl bg-white border-2 ${avatarRing} shadow-2xs flex items-center justify-center text-base shrink-0 self-end`}>
                    {character.avatar}
                  </div>
                )}

                <div
                  className={`max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    isUser
                      ? 'bg-[#15803D] text-white rounded-br-none shadow-xs font-medium'
                      : 'bg-stone-100 border border-stone-200 text-[#1F2937] rounded-bl-none shadow-2xs'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.content}</p>
                </div>

                {isUser && (
                  <div className="w-8 h-8 rounded-xl bg-stone-200 border border-stone-300 text-[#1F2937] flex items-center justify-center text-xs font-heading font-black shrink-0 self-end">
                    Alex
                  </div>
                )}
              </div>
            );
          })
        )}

        {isLoading && (
          <div className="flex gap-3 items-center text-[#4B5563] text-xs italic">
            <div className={`w-8 h-8 rounded-xl bg-white border-2 ${avatarRing} flex items-center justify-center text-base`}>
              {character.avatar}
            </div>
            <div className="bg-white border-2 border-stone-200 rounded-2xl px-4 py-2.5 flex items-center gap-1.5 shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-[#15803D] animate-pulse"></span>
              <span className="w-2 h-2 rounded-full bg-[#15803D] animate-pulse delay-75"></span>
              <span className="w-2 h-2 rounded-full bg-[#15803D] animate-pulse delay-150"></span>
              <span className="ml-1 text-[#4B5563] font-medium">{character.name} is thinking...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Composer */}
      <div className="p-3.5 border-t-2 border-stone-100 bg-white">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Message ${character.name}...`}
            className="flex-1 min-h-[44px] bg-stone-50 border-2 border-stone-300 rounded-xl px-4 py-2.5 text-sm text-[#1F2937] placeholder:text-stone-400 focus:outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-blue-100"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isLoading}
            aria-label="Send message"
            className="min-h-[44px] min-w-[44px] bg-[#15803D] hover:bg-[#166534] border-b-4 border-[#14532D] disabled:bg-stone-200 disabled:border-stone-300 disabled:text-stone-400 text-white font-bold rounded-xl transition-all shadow-xs flex items-center justify-center cursor-pointer disabled:cursor-not-allowed active:border-b-0 active:translate-y-1"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
