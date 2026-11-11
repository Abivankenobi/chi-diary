'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Send, Bot, User, Sparkles, MessageCircle, AlertCircle, RefreshCw } from 'lucide-react';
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

export default function ChatPanel({ characterId, diaryContext, onClearDiaryContext }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const character = CHARACTERS[characterId] || CHARACTERS.moss;

  useEffect(() => {
    loadChat();
  }, [characterId]);

  useEffect(() => {
    if (diaryContext) {
      setInputText(`I just wrote in my diary: "${diaryContext.slice(0, 140)}..." Can you help me reflect on this?`);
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
    <div className="flex flex-col h-[650px] bg-white rounded-2xl border border-stone-200/90 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-5 py-3.5 border-b border-stone-200 bg-stone-50/70 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white border border-stone-200 flex items-center justify-center text-xl shadow-xs">
            {character.avatar}
          </div>
          <div>
            <h3 className="font-bold text-stone-900 text-sm flex items-center gap-1.5">
              Chatting with {character.name}
            </h3>
            <p className="text-xs text-stone-500 font-medium">
              {character.style}
            </p>
          </div>
        </div>

        <button
          onClick={loadChat}
          title="Refresh chat"
          className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 rounded-lg transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-stone-50/30">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-stone-500">
            <span className="text-3xl mb-2">{character.avatar}</span>
            <p className="text-sm font-semibold text-stone-800">
              Say hello to {character.name}!
            </p>
            <p className="text-xs text-stone-500 max-w-xs mt-1">
              Share what’s on your mind today, ask for hints on a tricky concept, or reflect on your diary entry.
            </p>
            <div className="flex flex-wrap gap-2 justify-center mt-4">
              <button
                onClick={() => handleSendMessage("Can you explain how momentum works in physics?")}
                className="text-xs bg-white border border-stone-200 hover:border-emerald-300 text-stone-700 font-medium px-3 py-1.5 rounded-full shadow-2xs"
              >
                Explain a physics concept
              </button>
              <button
                onClick={() => handleSendMessage("I feel overwhelmed with school this week.")}
                className="text-xs bg-white border border-stone-200 hover:border-emerald-300 text-stone-700 font-medium px-3 py-1.5 rounded-full shadow-2xs"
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
                  <div className="w-8 h-8 rounded-xl bg-white border border-stone-200 shadow-2xs flex items-center justify-center text-base flex-shrink-0">
                    {character.avatar}
                  </div>
                )}

                <div
                  className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-2xs ${
                    isUser
                      ? 'bg-emerald-600 text-white rounded-br-none'
                      : 'bg-white border border-stone-200 text-stone-800 rounded-bl-none'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.content}</p>
                </div>

                {isUser && (
                  <div className="w-8 h-8 rounded-xl bg-stone-200 text-stone-700 flex items-center justify-center text-xs font-bold flex-shrink-0">
                    Alex
                  </div>
                )}
              </div>
            );
          })
        )}

        {isLoading && (
          <div className="flex gap-3 items-center text-stone-400 text-xs italic">
            <div className="w-8 h-8 rounded-xl bg-white border border-stone-200 flex items-center justify-center text-base">
              {character.avatar}
            </div>
            <div className="bg-white border border-stone-200 rounded-2xl px-4 py-2.5 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse delay-75"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse delay-150"></span>
              <span className="ml-1 text-stone-500 font-medium">{character.name} is thinking...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Field */}
      <div className="p-3 border-t border-stone-200 bg-white">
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
            className="flex-1 bg-stone-50 border border-stone-200 rounded-xl px-4 py-2.5 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isLoading}
            className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-medium p-2.5 rounded-xl transition-all shadow-xs flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
