'use client';

import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, Sparkles, X, ChevronRight, Send, RefreshCw, PanelRightClose, PanelRightOpen, Shield } from 'lucide-react';
import { useCompanionChat } from './CompanionChatContext';
import HelpLadder from './HelpLadder';
import MentorDialog from './MentorDialog';
import { CHARACTERS } from '@/lib/characters';

interface CompanionDockProps {
  subject: string;
  problem: string;
  isOpen: boolean;
  onToggle: () => void;
  onHintRevealed?: (tier: 1 | 2 | 3) => void;
  activeTab?: 'chat' | 'ladder';
}

export default function CompanionDock({
  subject,
  problem,
  isOpen,
  onToggle,
  onHintRevealed,
  activeTab: initialTab = 'ladder',
}: CompanionDockProps) {
  const [activeTab, setActiveTab] = useState<'chat' | 'ladder'>(initialTab);
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const {
    messages,
    isLoading,
    characterId,
    sendMessage,
    loadChat,
  } = useCompanionChat();

  const character = CHARACTERS[characterId] || CHARACTERS.moss;

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (activeTab === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, activeTab, isLoading]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() || isLoading) return;
    const text = inputText;
    setInputText('');
    await sendMessage(text, { source: 'companion_dock', subject, problem });
  };

  const handleQuickPrompt = async (promptText: string) => {
    await sendMessage(promptText, { source: 'quick_prompt', subject, problem });
  };

  return (
    <>
      {/* Floating Action Pill on Mobile & Tablet (< 1024px) or when collapsed on desktop */}
      {!isOpen && (
        <button
          type="button"
          onClick={onToggle}
          className="fixed bottom-20 lg:bottom-8 right-4 lg:right-6 z-40 bg-[#15803D] hover:bg-[#166534] text-white border-2 border-[#14532D] px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2 font-heading font-black text-xs transition-transform hover:scale-105 active:scale-95 cursor-pointer"
        >
          <span className="text-base">{character.avatar}</span>
          <span>Ask {character.name} &amp; Hints</span>
          <span className="w-2 h-2 rounded-full bg-[#86EFAC] animate-ping" />
        </button>
      )}

      {/* Dock Container */}
      <div
        className={`fixed inset-y-0 right-0 z-50 w-full sm:w-[420px] bg-white border-l-2 border-stone-200 shadow-2xl flex flex-col transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Dock Header */}
        <div className="p-3.5 border-b-2 border-stone-100 bg-stone-50/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-white border-2 border-stone-200 flex items-center justify-center text-lg shadow-2xs">
              {character.avatar}
            </div>
            <div>
              <h3 className="font-heading font-black text-[#1F2937] text-xs leading-none">
                {character.name}&apos;s Study Studio
              </h3>
              <p className="text-[10px] text-stone-500 font-medium mt-0.5">
                {character.style.split(',')[0]} &bull; {subject}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={loadChat}
              title="Refresh conversation"
              className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-200/60"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggle}
              title="Close panel"
              className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-200/60"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab Controls (Help Ladder vs AI Chat) */}
        <div className="p-2 border-b border-stone-100 bg-white flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('ladder')}
            className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-heading font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'ladder'
                ? 'bg-[#2563EB] text-white shadow-2xs'
                : 'bg-stone-100 text-[#4B5563] hover:bg-stone-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Help Ladder</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-heading font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'chat'
                ? 'bg-[#15803D] text-white shadow-2xs'
                : 'bg-stone-100 text-[#4B5563] hover:bg-stone-200'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>AI Companion</span>
          </button>
        </div>

        {/* Tab Content 1: Help Ladder */}
        {activeTab === 'ladder' && (
          <div className="flex-1 overflow-y-auto p-4 bg-[#F8FAFC]">
            <HelpLadder
              subject={subject}
              problem={problem}
              onHintRevealed={onHintRevealed}
            />
          </div>
        )}

        {/* Tab Content 2: AI Chat Feed */}
        {activeTab === 'chat' && (
          <div className="flex-1 flex flex-col min-h-0 bg-[#F8FAFC]">
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-4 text-[#4B5563] space-y-2">
                  <span className="text-3xl">{character.avatar}</span>
                  <p className="text-xs font-heading font-black text-[#1F2937]">
                    Ready to help with {subject}
                  </p>
                  <p className="text-[11px] text-stone-500 max-w-xs leading-relaxed">
                    Ask me to rephrase the question, walk through an intuition check, or clarify a definition.
                  </p>
                  <div className="pt-2 flex flex-col gap-1.5 w-full">
                    <button
                      type="button"
                      onClick={() => handleQuickPrompt(`Can you explain the intuition behind this ${subject} problem in simple terms?`)}
                      className="text-xs text-left p-2 rounded-xl bg-white border border-stone-200 hover:border-[#15803D] text-[#1F2937] font-medium"
                    >
                      💡 Explain the intuition in simple terms
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickPrompt(`What is the common pitfall students make on this topic?`)}
                      className="text-xs text-left p-2 rounded-xl bg-white border border-stone-200 hover:border-[#15803D] text-[#1F2937] font-medium"
                    >
                      ⚠️ What is the most common mistake here?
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
                        onSelectAlternative={(alt) => handleQuickPrompt(`I would like to: ${alt}`)}
                      />
                    );
                  }

                  return (
                    <div key={m.id} className={`flex gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
                      {!isUser && (
                        <div className="w-6 h-6 rounded-lg bg-white border border-stone-200 flex items-center justify-center text-xs shrink-0 self-end">
                          {character.avatar}
                        </div>
                      )}
                      <div
                        className={`max-w-[85%] rounded-2xl p-3 text-xs leading-relaxed ${
                          isUser
                            ? 'bg-[#15803D] text-white rounded-br-xs font-medium'
                            : 'bg-white border border-stone-200 text-[#1F2937] rounded-bl-xs shadow-2xs font-normal'
                        }`}
                      >
                        {m.content}
                      </div>
                    </div>
                  );
                })
              )}
              {isLoading && (
                <div className="flex gap-2 items-center text-xs text-stone-400 p-2">
                  <span className="w-2 h-2 rounded-full bg-stone-400 animate-ping" />
                  <span>{character.name} is thinking...</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Chat Composer */}
            <form onSubmit={handleSend} className="p-3 border-t-2 border-stone-100 bg-white flex gap-2">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={`Ask ${character.name} for guidance...`}
                className="flex-1 bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-xs text-[#1F2937] placeholder:text-stone-400 focus:outline-none focus:border-[#15803D]"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isLoading}
                className="w-8 h-8 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white flex items-center justify-center disabled:opacity-40 transition-opacity"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}
      </div>
    </>
  );
}
