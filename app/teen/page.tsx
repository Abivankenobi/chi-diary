'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/shared/Header';
import CharacterSelector from '@/components/teen/CharacterSelector';
import DiaryEditor from '@/components/teen/DiaryEditor';
import ChatPanel from '@/components/teen/ChatPanel';
import StudyGamificationHUD from '@/components/teen/StudyGamificationHUD';
import { BookOpen, MessageSquare, Sparkles, ShieldCheck } from 'lucide-react';

export default function TeenPage() {
  const [characterId, setCharacterId] = useState<string>('moss');
  const [activeTab, setActiveTab] = useState<'both' | 'diary' | 'chat'>('both');
  const [diaryContextForChat, setDiaryContextForChat] = useState<string | undefined>(undefined);

  useEffect(() => {
    fetch('/api/character')
      .then(r => r.json())
      .then(d => {
        if (d.preferences?.characterId) {
          setCharacterId(d.preferences.characterId);
        }
      })
      .catch(() => {});
  }, []);

  const handleSelectCharacter = async (newCharId: string) => {
    setCharacterId(newCharId);
    try {
      await fetch('/api/character', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ characterId: newCharId }),
      });
    } catch (err) {
      console.error('Failed to save character preference:', err);
    }
  };

  const handleDiscussDiaryEntry = (content: string) => {
    setDiaryContextForChat(content);
    // On small screens, switch to chat view
    if (window.innerWidth < 1024) {
      setActiveTab('chat');
    }
  };

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col font-sans">
      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Teen Onboarding & Persona Selection */}
        <CharacterSelector
          selectedCharacterId={characterId}
          onSelectCharacter={handleSelectCharacter}
        />

        {/* Gamified Study Hours & Streaks HUD */}
        <StudyGamificationHUD />

        {/* View Switcher for responsive layouts */}
        <div className="lg:hidden flex items-center justify-center mb-6">
          <div className="bg-white border border-stone-200 p-1 rounded-xl flex items-center">
            <button
              onClick={() => setActiveTab('diary')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                activeTab === 'diary' ? 'bg-emerald-600 text-white' : 'text-stone-600'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" /> Diary Journal
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                activeTab === 'chat' ? 'bg-emerald-600 text-white' : 'text-stone-600'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" /> Companion Chat
            </button>
          </div>
        </div>

        {/* Main Work Area: Side-by-side Diary & Chat */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Diary Editor Column */}
          <div className={`lg:col-span-7 ${activeTab === 'chat' ? 'hidden lg:block' : 'block'}`}>
            <DiaryEditor onDiscussEntry={handleDiscussDiaryEntry} />
          </div>

          {/* Chat Panel Column */}
          <div className={`lg:col-span-5 ${activeTab === 'diary' ? 'hidden lg:block' : 'block'}`}>
            <ChatPanel
              characterId={characterId}
              diaryContext={diaryContextForChat}
              onClearDiaryContext={() => setDiaryContextForChat(undefined)}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
